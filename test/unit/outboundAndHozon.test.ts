// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  ClientKeystore,
  decryptSealedMailBundle,
  generateX25519Keypair,
} from "../../src/mail/crypto.ts";
import {
  HOZON_HANDOFF_SCHEMA,
  HOZON_INTENT_ACTION,
  MAX_ATTACHMENT_BYTES,
  dispatchHozonAttachmentHandoff,
  prepareHozonAttachmentHandoff,
  sanitizeAttachmentFilename,
} from "../../src/mail/hozonHandoff.ts";
import {
  assertReceiptSecretFree,
  getOutboundProviderStatus,
  sendOutboundMail,
} from "../../src/mail/outbound.ts";
import {
  classifyMailTriage,
  createManimaniHandoffMarker,
} from "../../src/mail/triage.ts";
import type { AwaiShell, OpenTarget } from "../../src/osdk/awaiShell.ts";

describe("outbound mail adapter fail-closed contract", () => {
  it("never fakes sent and retains draft when unconfigured or missing credentials or consent", async () => {
    let fetchCalled = false;
    const guardFetch: typeof fetch = async () => {
      fetchCalled = true;
      throw new Error("Should not call fetch");
    };

    const unconfigured = await sendOutboundMail(
      { provider: "none" },
      { draftId: "d1", to: ["a@example.com"], subject: "Hello", text: "Body", consentGranted: true },
      { fetchImpl: guardFetch },
    );
    expect(unconfigured).toMatchObject({ ok: false, sent: false, status: "queued_unconfigured", draftRetained: true });

    for (const provider of ["resend", "ses", "smtp-bridge", "gmail-api"] as const) {
      const noCred = await sendOutboundMail(
        { provider, bridgeEndpoint: "https://bridge.awai.network/send" },
        { draftId: "d2", to: ["a@example.com"], subject: "Hello", text: "Body", consentGranted: true },
        { fetchImpl: guardFetch },
      );
      expect(noCred).toMatchObject({ ok: false, sent: false, status: "queued_unconfigured", draftRetained: true });
      expect(getOutboundProviderStatus({ provider }).canSend).toBe(false);
    }

    const noConsent = await sendOutboundMail(
      {
        provider: "resend",
        bridgeEndpoint: "https://bridge.awai.network/send",
        apiCredential: "opaque-session-ref",
      },
      { draftId: "d3", to: ["a@example.com"], subject: "Hello", text: "Body", consentGranted: false },
      { fetchImpl: guardFetch },
    );
    expect(noConsent).toMatchObject({ ok: false, sent: false, status: "queued_consent_required", draftRetained: true });
    expect(fetchCalled).toBe(false);
  });

  it("seals Awai-to-Awai encrypted relay envelope and keeps receipts secret-free", async () => {
    const recipient = await generateX25519Keypair();
    let capturedBody: Record<string, unknown> | null = null;
    const mockFetch: typeof fetch = async (_input, init) => {
      capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      return new Response(JSON.stringify({ ok: true, message_id: "relay-msg-42" }), { status: 202 });
    };

    const result = await sendOutboundMail(
      {
        provider: "awai-relay-encrypted",
        relayBaseUrl: "https://relay.itonami.cloud",
        inboxId: "inbox_sender",
        senderAddress: "alice@email.awai.network",
        bearerKey: "rk_sender_token",
      },
      {
        draftId: "d4",
        to: ["bob@email.awai.network"],
        subject: "秘密の件名",
        text: "秘密の本文です",
        recipientPubB64url: recipient.pubB64url,
        recipientId: recipient.didKey,
        consentGranted: true,
      },
      { fetchImpl: mockFetch },
    );

    expect(result.ok).toBe(true);
    expect(result.sent).toBe(true);
    expect(capturedBody).toBeTruthy();
    expect(JSON.stringify(capturedBody!.envelope)).not.toContain("秘密の件名");
    expect(JSON.stringify(capturedBody!.envelope)).not.toContain("秘密の本文です");

    const ks = new ClientKeystore();
    await ks.unlock(recipient.pkcs8);
    const opened = await decryptSealedMailBundle(
      {
        envelope: capturedBody!.envelope as never,
        raw: capturedBody!.raw as string[],
        parsed: capturedBody!.parsed as string[],
      },
      ks,
    );
    expect(opened.subject).toBe("秘密の件名");
    expect(opened.text).toBe("秘密の本文です");
    expect(assertReceiptSecretFree(result)).toBe(true);
    expect(assertReceiptSecretFree({ leaked: ["re", "live12345"].join("_") })).toBe(false);
  });
});

describe("Hozon encrypted attachment handoff", () => {
  it("seals attachment bytes, verifies zero plaintext leak, and supports native/web dispatch", async () => {
    const kp = await generateX25519Keypair();
    const secretText = "TOP_SECRET_PDF_PAYLOAD_88421";
    const handoff = await prepareHozonAttachmentHandoff({
      kind: "plaintext-to-seal",
      filename: "会議資料.pdf",
      mimeType: "application/pdf",
      plaintextBytes: new TextEncoder().encode(secretText),
      recipientId: kp.didKey,
      recipientPubB64url: kp.pubB64url,
      sourceMessageId: "msg-123",
      sourceInboxId: "inbox_abc",
    });

    expect(handoff.schema).toBe(HOZON_HANDOFF_SCHEMA);
    expect(handoff.intentAction).toBe(HOZON_INTENT_ACTION);
    expect(handoff.openTarget.app).toBe("hozon");
    expect(handoff.openTarget.objectType).toBe("EncryptedFileRecord");
    expect(handoff.openTarget.primaryKey).toMatch(/^[A-Za-z0-9._:@-]{1,160}$/);
    expect(handoff.encryptedBlob.cid.startsWith("bafkrei")).toBe(true);
    expect(handoff.encryptedBlob.ciphertextSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(handoff.zeroPlaintextLeak).toBe(true);
    expect(JSON.stringify(handoff)).not.toContain(secretText);

    const webDispatch = await dispatchHozonAttachmentHandoff(handoff, {
      native: false,
      open: async () => ({ ok: false, reason: "no-host" }),
      launchTarget: async () => null,
    });
    expect(webDispatch).toMatchObject({ ok: true, mode: "web-handoff-ready" });

    const openedTargets: OpenTarget[] = [];
    const nativeShell: AwaiShell = {
      native: true,
      open: async (target) => {
        openedTargets.push(target);
        return { ok: true };
      },
      launchTarget: async () => null,
    };
    const nativeDispatch = await dispatchHozonAttachmentHandoff(handoff, nativeShell);
    expect(nativeDispatch).toMatchObject({ ok: true, mode: "android-open-object" });
    expect(openedTargets).toEqual([handoff.openTarget]);
  });

  it("rejects path traversal filenames and attachments exceeding 25 MiB", async () => {
    expect(sanitizeAttachmentFilename("../etc/passwd").ok).toBe(false);
    expect(sanitizeAttachmentFilename("a/b.pdf").ok).toBe(false);
    expect(sanitizeAttachmentFilename("a\\b.pdf").ok).toBe(false);

    const kp = await generateX25519Keypair();
    await expect(
      prepareHozonAttachmentHandoff({
        kind: "pre-sealed",
        filename: "big.bin",
        mimeType: "application/octet-stream",
        plaintextSizeBytes: MAX_ATTACHMENT_BYTES + 1,
        envelope: {
          "envelope/id": "id",
          "envelope/version": 1,
          "envelope/alg": "aes-256-gcm",
          "envelope/kdf": "hkdf-sha256",
          "envelope/kem": "x25519",
          "envelope/chunk-bytes": 1024,
          "envelope/chunks": 1,
          "envelope/nonce-epoch": 0,
          "envelope/recipients": [],
        },
        sealedChunks: [new Uint8Array([1, 2, 3])],
        sourceMessageId: "m",
        sourceInboxId: "i",
      }),
    ).rejects.toThrow(/25 MiB/);
  });
});

describe("Manimani / JUN-385 triage classifier", () => {
  it("classifies action-required, ticket-travel, finance, and unread-external and emits handoff marker", () => {
    const mail = {
      id: "m-triage-1",
      threadId: "thr-1",
      from: "booking@airline.example.com",
      subject: "【至急】航空券予約と領収書のご確認（PNR: AWAI78）",
      text: "搭乗日: 2027-01-12 お支払い合計 ¥46,500",
      receivedAt: "2026-12-29T00:00:00.000Z",
      isRead: false,
      attachments: [{ filename: "ticket.pdf" }],
    };
    const triage = classifyMailTriage(mail);
    expect(triage.categories).toEqual(["action-required", "ticket-travel", "finance", "unread-external"]);
    expect(triage.priority).toBe("high");
    expect(triage.entities.some((e) => e.kind === "amount" && e.value === "¥46,500")).toBe(true);
    expect(triage.entities.some((e) => e.kind === "date" && e.value === "2027-01-12")).toBe(true);
    expect(triage.entities.some((e) => e.kind === "reference" && e.value.includes("AWAI78"))).toBe(true);
    expect(triage.entities.some((e) => e.kind === "attachment" && e.value === "ticket.pdf")).toBe(true);

    const marker = createManimaniHandoffMarker(mail, triage, true, "2026-12-29T01:00:00.000Z");
    expect(marker.schema).toBe("awai.manimani.triage-handoff.v1");
    expect(marker.issueRef).toBe("JUN-385");
    expect(marker.handoffState).toBe("queued-for-manimani");
  });
});
