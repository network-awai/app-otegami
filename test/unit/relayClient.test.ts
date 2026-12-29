// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  ClientKeystore,
  encodeBase64,
  generateX25519Keypair,
  sealMailBundle,
} from "../../src/mail/crypto.ts";
import {
  assembleClientThreads,
  listInboxMessages,
  probeRelayHealth,
  syncRelayInbox,
  toJmapEmail,
  validateRelayBaseUrl,
} from "../../src/mail/relayClient.ts";

describe("validateRelayBaseUrl", () => {
  it("accepts HTTPS public relay and rejects HTTP, SSRF private hosts, and GFTD hosts", () => {
    expect(validateRelayBaseUrl("https://relay.itonami.cloud/")).toEqual({
      ok: true,
      url: "https://relay.itonami.cloud",
    });
    expect(validateRelayBaseUrl("http://relay.itonami.cloud").ok).toBe(false);
    expect(validateRelayBaseUrl("https://127.0.0.1:8788").ok).toBe(false);
    expect(validateRelayBaseUrl("https://169.254.169.254/latest").ok).toBe(false);
    expect(validateRelayBaseUrl("https://10.0.0.1").ok).toBe(false);
    expect(validateRelayBaseUrl("https://192.168.1.5").ok).toBe(false);
    expect(validateRelayBaseUrl("https://mail.gftd.jp").ok).toBe(false);
    expect(validateRelayBaseUrl("https://user:pass@relay.itonami.cloud").ok).toBe(false);
  });
});

describe("probeRelayHealth", () => {
  it("reports live, degraded, error, and offline/CORS honestly", async () => {
    const liveFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          ok: true,
          service: "awai-email-inbound",
          checks: { directory: true, mailStore: true },
          allowedDomains: ["email.awai.network"],
          zeroAccess: true,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    const live = await probeRelayHealth("https://relay.itonami.cloud", { fetchImpl: liveFetch });
    expect(live.status).toBe("live");
    expect(live.statusCode).toBe(200);
    expect(live.zeroAccess).toBe(true);
    expect(live.checks).toEqual({ directory: true, mailStore: true });

    const degradedFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ ok: false, checks: { directory: true, mailStore: false } }), { status: 503 });
    const degraded = await probeRelayHealth("https://relay.itonami.cloud", { fetchImpl: degradedFetch });
    expect(degraded.status).toBe("degraded");
    expect(degraded.statusCode).toBe(503);

    const badJsonFetch: typeof fetch = async () => new Response("not-json", { status: 500 });
    const errRes = await probeRelayHealth("https://relay.itonami.cloud", { fetchImpl: badJsonFetch });
    expect(errRes.status).toBe("error");

    const corsFetch: typeof fetch = async () => {
      throw new TypeError("Failed to fetch");
    };
    const offline = await probeRelayHealth("https://relay.itonami.cloud", { fetchImpl: corsFetch });
    expect(offline.status).toBe("offline");
    expect(offline.corsSuspected).toBe(true);

    const timeoutFetch: typeof fetch = async (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const abortErr = new Error("Aborted");
          abortErr.name = "AbortError";
          reject(abortErr);
        });
      });
    const timedOut = await probeRelayHealth("https://relay.itonami.cloud", {
      fetchImpl: timeoutFetch,
      timeoutMs: 25,
    });
    expect(timedOut.status).toBe("offline");
    expect(timedOut.detail).toBe("timeout");
  });
});

describe("listInboxMessages and syncRelayInbox", () => {
  it("fails closed when credentials are missing or unauthorized or keystore is locked", async () => {
    const missing = await listInboxMessages({ baseUrl: "https://relay.itonami.cloud", inboxId: "", bearerKey: "" });
    expect(missing.ok).toBe(false);
    expect(missing.code).toBe("missing-credentials");

    const unauthFetch: typeof fetch = async () => new Response(JSON.stringify({ ok: false }), { status: 401 });
    const unauth = await listInboxMessages(
      { baseUrl: "https://relay.itonami.cloud", inboxId: "inbox_1", bearerKey: "rk_bad" },
      null,
      { fetchImpl: unauthFetch },
    );
    expect(unauth.ok).toBe(false);
    expect(unauth.code).toBe("unauthorized");

    const ks = new ClientKeystore();
    const listOnlyFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ ok: true, messages: [{ id: "m1" }] }), { status: 200 });
    const locked = await syncRelayInbox(
      { baseUrl: "https://relay.itonami.cloud", inboxId: "inbox_1", bearerKey: "rk_ok" },
      ks,
      null,
      { fetchImpl: listOnlyFetch },
    );
    expect(locked.ok).toBe(false);
    expect(locked.code).toBe("keystore-locked");
    expect(locked.indexCount).toBe(1);
    expect(locked.messages).toHaveLength(0);
  });

  it("syncs, decrypts, tracks cursor incrementally, threads client-side, and projects JMAP", async () => {
    const kp = await generateX25519Keypair();
    const ks = new ClientKeystore();
    await ks.unlock(kp.pkcs8);

    const makeSealed = async (idTag: string, subject: string, body: string, receivedAt: string, refs?: string) => {
      const raw = new TextEncoder().encode(`Subject: ${subject}\r\n\r\n${body}`);
      return sealMailBundle({
        inboxId: "inbox_live",
        rawBytes: raw,
        parts: {
          from: "alice@example.com",
          to: ["j@email.awai.network"],
          subject,
          text: body,
          messageId: `<${idTag}@example.com>`,
          headers: refs ? { references: refs } : {},
          spf: "pass",
          dkim: "pass",
          dmarc: "pass",
        },
        recipientId: kp.didKey,
        recipientPubB64url: kp.pubB64url,
        receivedAt,
      });
    };

    const m1 = await makeSealed("msg1", "至急: 見積書のご確認", "請求金額 ¥50,000 です。", "2026-12-29T01:00:00.000Z");
    const m2 = await makeSealed("msg2", "Re: 至急: 見積書のご確認", "修正版を送付しました。", "2026-12-29T02:00:00.000Z", "<msg1@example.com>");

    const calls: string[] = [];
    const fetchMock: typeof fetch = async (input, init) => {
      const url = String(input);
      calls.push(url);
      expect((init?.headers as Record<string, string>)?.Authorization).toBe("Bearer rk_test_token");
      if (url.endsWith("/messages")) {
        return new Response(
          JSON.stringify({ ok: true, messages: [m1.wireIndex, m2.wireIndex], next_cursor: "cur-2" }),
          { status: 200 },
        );
      }
      if (url.endsWith(`/messages/${m1.wireIndex.id}`)) {
        return new Response(
          JSON.stringify({
            ok: true,
            index: m1.wireIndex,
            envelope: m1.envelope,
            raw: m1.rawChunks.map(encodeBase64),
            parsed: m1.parsedChunks.map(encodeBase64),
          }),
          { status: 200 },
        );
      }
      if (url.endsWith(`/messages/${m2.wireIndex.id}`)) {
        return new Response(
          JSON.stringify({
            ok: true,
            index: m2.wireIndex,
            envelope: m2.envelope,
            raw: m2.rawChunks.map(encodeBase64),
            parsed: m2.parsedChunks.map(encodeBase64),
          }),
          { status: 200 },
        );
      }
      return new Response("not-found", { status: 404 });
    };

    const first = await syncRelayInbox(
      { baseUrl: "https://relay.itonami.cloud", inboxId: "inbox_live", bearerKey: "rk_test_token" },
      ks,
      null,
      { fetchImpl: fetchMock },
    );
    expect(first.ok).toBe(true);
    expect(first.messages).toHaveLength(2);
    expect(first.failures).toHaveLength(0);
    expect(first.cursor.nextCursor).toBe("cur-2");
    expect(first.threads).toHaveLength(1);
    expect(first.threads[0]!.messageCount).toBe(2);
    expect(first.messages.every((m) => m.isDemo === false)).toBe(true);

    const jmap = toJmapEmail(first.messages[0]!);
    expect(jmap.blobId).toBe(first.messages[0]!.cid);
    expect(assembleClientThreads(first.messages)).toHaveLength(1);

    const beforeSecondCalls = calls.length;
    const second = await syncRelayInbox(
      { baseUrl: "https://relay.itonami.cloud", inboxId: "inbox_live", bearerKey: "rk_test_token" },
      ks,
      first.cursor,
      {
        fetchImpl: async (input) => {
          calls.push(String(input));
          return new Response(JSON.stringify({ ok: true, messages: [m1.wireIndex, m2.wireIndex], next_cursor: "cur-2" }), { status: 200 });
        },
      },
    );
    expect(second.ok).toBe(true);
    expect(second.messages).toHaveLength(0);
    expect(calls.length - beforeSecondCalls).toBe(1);
  });
});
