// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  ClientKeystore,
  P2P_ENVELOPE_SCHEMA,
  STORE_SCHEMA,
  b64url,
  cidForDigest,
  concatBytes,
  decryptSealedMailBundle,
  ed25519DidKey,
  encodeBase64,
  generateX25519Keypair,
  p2pSigningMessage,
  parseEd25519DidKey,
  parseX25519PrivateKeyInput,
  relayReceiptMessage,
  sealMailBundle,
  sha256Hex,
  shortDigest,
  verifyP2pEnvelope,
  verifyRelayReceipt,
  type P2pMailEnvelope,
  type RelayReceipt,
} from "../../src/mail/crypto.ts";
import { parseEdn, toEdn } from "../../src/mail/edn.ts";

const SECRET_SUBJECT = "CONFIDENTIAL_SUBJECT_ALPACA_98765";
const SECRET_BODY = "CONFIDENTIAL_BODY_CAPYBARA_43210";

function buildRawMime(to: string, subject: string, body: string): Uint8Array {
  return new TextEncoder().encode(
    [
      "Authentication-Results: relay.itonami.cloud; spf=pass; dkim=pass; dmarc=pass",
      "From: Sender <sender@example.com>",
      `To: ${to}`,
      `Subject: ${subject}`,
      "Message-ID: <msg-1@example.com>",
      "Content-Type: text/plain; charset=utf-8",
      "",
      body,
      "",
    ].join("\r\n"),
  );
}

describe("EDN parser/serializer compatibility (mail-relay PR #30)", () => {
  it("quotes non-keyword string map keys and round-trips keywords/sets/vectors", () => {
    const map = {
      ":mail-relay/accounts": {
        "inbox_abc": {
          ":mail-relay.account/id": "inbox_abc",
          ":mail-relay.account/state": "active",
        },
      },
      "email.awai.network": true,
    };
    const edn = toEdn(map);
    expect(edn).toContain('"inbox_abc"');
    expect(edn).toContain('"email.awai.network"');
    expect(edn).toContain(":mail-relay/accounts");
    expect(parseEdn(edn)).toEqual(map);
  });
});

describe("X25519 key parsing and ClientKeystore (ADR-0093)", () => {
  it("accepts PKCS#8 b64url, raw 32B b64url, hex, PEM, and OKP/X25519 JWK", async () => {
    const kp = await generateX25519Keypair();
    const raw32 = kp.pkcs8.slice(16);
    const pemBody = encodeBase64(kp.pkcs8).match(/.{1,64}/g)!.join("\n");
    const pem = `-----BEGIN PRIVATE KEY-----\n${pemBody}\n-----END PRIVATE KEY-----`;
    const jwk = JSON.stringify({ kty: "OKP", crv: "X25519", d: b64url(raw32), x: kp.pubB64url });
    const hex96 = [...kp.pkcs8].map((b) => b.toString(16).padStart(2, "0")).join("");
    const hex64 = [...raw32].map((b) => b.toString(16).padStart(2, "0")).join("");

    for (const variant of [b64url(kp.pkcs8), b64url(raw32), pem, jwk, hex96, hex64, kp.pkcs8, raw32]) {
      const ks = new ClientKeystore();
      const info = await ks.unlock(variant);
      expect(info.pubB64url).toBe(kp.pubB64url);
      expect(info.didKey).toBe(kp.didKey);
      expect(info.pubFingerprint).toBe(kp.pubFingerprint);
      ks.lock();
      expect(ks.status).toBe("locked");
      expect(ks.info).toBeNull();
    }
  });

  it("rejects malformed keys without leaking input text", () => {
    const fakeSecret = "super-secret-do-not-leak-value";
    expect(() => parseX25519PrivateKeyInput(fakeSecret)).toThrow();
    try {
      parseX25519PrivateKeyInput(fakeSecret);
    } catch (err) {
      expect(String(err)).not.toContain(fakeSecret);
    }
    expect(() => parseX25519PrivateKeyInput("")).toThrow();
    expect(() => parseX25519PrivateKeyInput(JSON.stringify({ kty: "OKP", crv: "Ed25519", d: "AAAA" }))).toThrow();
  });
});

describe("X25519 sealed-box round-trip and fail-closed verification", () => {
  it("decrypts single-chunk wire bundle with exact byte match and verifies CID/digest/zero-leakage", async () => {
    const kp = await generateX25519Keypair();
    const rawMime = buildRawMime("inbox@email.awai.network", SECRET_SUBJECT, SECRET_BODY);
    const sealed = await sealMailBundle({
      inboxId: "inbox_test01",
      rawBytes: rawMime,
      parts: {
        from: "sender@example.com",
        to: ["inbox@email.awai.network"],
        subject: SECRET_SUBJECT,
        text: SECRET_BODY,
        messageId: "<msg-1@example.com>",
        spf: "pass",
        dkim: "pass",
        dmarc: "pass",
      },
      recipientId: kp.didKey,
      recipientPubB64url: kp.pubB64url,
      receivedAt: "2026-12-29T06:00:00.000Z",
      custody: "self",
    });

    const ks = new ClientKeystore();
    await ks.unlock(kp.pkcs8);
    const decrypted = await decryptSealedMailBundle(
      {
        envelope: sealed.envelope,
        raw: sealed.rawChunks.map(encodeBase64),
        parsed: sealed.parsedChunks.map(encodeBase64),
        index: sealed.wireIndex,
      },
      ks,
      { includeRawPlaintext: true },
    );

    expect(decrypted.rawPlaintext).toEqual(rawMime);
    expect(decrypted.plaintextDigest).toBe(await sha256Hex(rawMime));
    expect(decrypted.id).toBe(shortDigest(decrypted.plaintextDigest));
    expect(decrypted.ciphertextDigest).toBe(await sha256Hex(concatBytes(sealed.rawChunks)));
    expect(decrypted.cid).toBe(cidForDigest(decrypted.ciphertextDigest));
    expect(decrypted.cid.startsWith("bafkrei")).toBe(true);
    expect(decrypted.subject).toBe(SECRET_SUBJECT);
    expect(decrypted.text).toBe(SECRET_BODY);
    expect(decrypted.spf).toBe("pass");
    expect(decrypted.indexChecked).toBe(true);
    expect(decrypted.zeroLeakageChecked).toBe(true);
    expect(sealed.envelopeJson).not.toContain(SECRET_SUBJECT);
    expect(sealed.indexEdn).not.toContain(SECRET_BODY);
  });

  it("decrypts >1 MiB multi-chunk envelope from EDN index", async () => {
    const kp = await generateX25519Keypair();
    const bigBody = "A".repeat(1_200_000) + SECRET_BODY;
    const rawMime = buildRawMime("j@email.awai.network", SECRET_SUBJECT, bigBody);
    const sealed = await sealMailBundle({
      inboxId: "inbox_multi",
      rawBytes: rawMime,
      parts: {
        from: "sender@example.com",
        to: ["j@email.awai.network"],
        subject: SECRET_SUBJECT,
        text: bigBody,
      },
      recipientId: kp.didKey,
      recipientPubB64url: kp.pubB64url,
      receivedAt: "2026-12-29T06:01:00.000Z",
    });

    expect(sealed.rawChunks.length).toBe(2);
    const decrypted = await decryptSealedMailBundle(
      {
        envelopeJson: sealed.envelopeJson,
        rawChunks: sealed.rawChunks,
        parsedChunks: sealed.parsedChunks,
        indexEdnText: sealed.indexEdn,
      },
      b64url(kp.pkcs8),
      { includeRawPlaintext: true },
    );

    expect(decrypted.rawChunksCount).toBe(2);
    expect(decrypted.rawPlaintext).toEqual(rawMime);
    expect(decrypted.text).toBe(bigBody);
    expect(STORE_SCHEMA).toBe("mail-relay.store.v1");
  });

  it("fails closed on locked keystore, wrong key, tampered ciphertext, wrong AAD/id, and index CID mismatch", async () => {
    const kp = await generateX25519Keypair();
    const other = await generateX25519Keypair();
    const rawMime = buildRawMime("j@email.awai.network", SECRET_SUBJECT, SECRET_BODY);
    const sealed = await sealMailBundle({
      inboxId: "inbox_sec",
      rawBytes: rawMime,
      parts: { from: "sender@example.com", to: ["j@email.awai.network"], subject: SECRET_SUBJECT, text: SECRET_BODY },
      recipientId: kp.didKey,
      recipientPubB64url: kp.pubB64url,
    });

    const lockedKs = new ClientKeystore();
    await expect(
      decryptSealedMailBundle({ envelope: sealed.envelope, rawChunks: sealed.rawChunks, parsedChunks: sealed.parsedChunks }, lockedKs),
    ).rejects.toThrow(/locked/i);

    await expect(
      decryptSealedMailBundle({ envelope: sealed.envelope, rawChunks: sealed.rawChunks, parsedChunks: sealed.parsedChunks }, other.pkcs8),
    ).rejects.toThrow(/matches/i);

    const tamperedRaw = [new Uint8Array(sealed.rawChunks[0]!)];
    tamperedRaw[0]![0] ^= 0xff;
    await expect(
      decryptSealedMailBundle({ envelope: sealed.envelope, rawChunks: tamperedRaw, parsedChunks: sealed.parsedChunks }, kp.pkcs8),
    ).rejects.toThrow();

    const tamperedEnv = {
      ...sealed.envelope,
      raw: { ...sealed.envelope.raw, "envelope/id": `${sealed.envelope.raw["envelope/id"]}-x` },
    };
    await expect(
      decryptSealedMailBundle({ envelope: tamperedEnv, rawChunks: sealed.rawChunks, parsedChunks: sealed.parsedChunks }, kp.pkcs8),
    ).rejects.toThrow();

    await expect(
      decryptSealedMailBundle(
        {
          envelope: sealed.envelope,
          rawChunks: sealed.rawChunks,
          parsedChunks: sealed.parsedChunks,
          index: { ...sealed.wireIndex, cid: "bafkrei0000000000000000000000000000000000000000000000000000" },
        },
        kp.pkcs8,
      ),
    ).rejects.toThrow(/index-cid-mismatch/);

    await expect(
      decryptSealedMailBundle({ envelope: sealed.envelope, rawChunks: [], parsedChunks: sealed.parsedChunks }, kp.pkcs8),
    ).rejects.toThrow(/chunk count mismatch/i);
  });
});

describe("Ed25519 receipt and P2P envelope verification", () => {
  it("verifies valid Ed25519 relay receipts and rejects tampered or untrusted receipts", async () => {
    const ed = (await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const pub = new Uint8Array(await crypto.subtle.exportKey("raw", ed.publicKey));
    const relayDid = ed25519DidKey(pub);
    const unsigned: Omit<RelayReceipt, "sig"> = {
      type: "mail/receipt",
      root: "did:key:zRootExample",
      from: "alice@example.com",
      to: "bob@email.awai.network",
      msg: "bafkreitestcid",
      at: 1767000000000,
      relay: relayDid,
    };
    const sigBuf = await crypto.subtle.sign(
      { name: "Ed25519" },
      ed.privateKey,
      new TextEncoder().encode(relayReceiptMessage({ ...unsigned, sig: "" })),
    );
    const receipt: RelayReceipt = { ...unsigned, sig: b64url(new Uint8Array(sigBuf)) };

    const valid = await verifyRelayReceipt(receipt, new Set([relayDid]));
    expect(valid.valid).toBe(true);
    expect(valid.trustedRelay).toBe(true);

    const untrusted = await verifyRelayReceipt(receipt, new Set(["did:key:zOtherRelay"]));
    expect(untrusted.valid).toBe(false);
    expect(untrusted.reason).toBe("untrusted-relay");

    const tampered = await verifyRelayReceipt({ ...receipt, from: "mallory@example.com" }, new Set([relayDid]));
    expect(tampered.valid).toBe(false);
    expect(tampered.reason).toBe("bad-signature");

    const xKp = await generateX25519Keypair();
    expect(parseEd25519DidKey(xKp.didKey)).toBeNull();
  });

  it("verifies P2P envelope signature, expiry, plaintext prohibition, and replay nonce", async () => {
    const ed = (await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const pub = new Uint8Array(await crypto.subtle.exportKey("raw", ed.publicKey));
    const senderDid = ed25519DidKey(pub);
    const now = 1_767_000_000_000;
    const base: P2pMailEnvelope = {
      schema: P2P_ENVELOPE_SCHEMA,
      id: "p2p-1",
      sender: senderDid,
      recipient: "did:key:zRecipient",
      ciphertextCid: "bafkreip2p",
      createdAt: now - 1000,
      expiresAt: now + 60_000,
      nonce: "nonce-1",
      signature: "",
    };
    const sigBuf = await crypto.subtle.sign(
      { name: "Ed25519" },
      ed.privateKey,
      new TextEncoder().encode(p2pSigningMessage(base)),
    );
    const env: P2pMailEnvelope = { ...base, signature: b64url(new Uint8Array(sigBuf)) };
    const seen = new Set<string>();

    expect((await verifyP2pEnvelope(env, now, seen)).ok).toBe(true);
    expect((await verifyP2pEnvelope(env, now, seen)).errors).toContain("replay-nonce");
    expect((await verifyP2pEnvelope({ ...env, nonce: "nonce-2", expiresAt: now - 1 }, now)).errors).toContain("expired");
    expect((await verifyP2pEnvelope({ ...env, nonce: "nonce-3", expiresAt: base.createdAt + 8 * 86400_000 }, now)).errors).toContain("ttl-too-long");
    expect((await verifyP2pEnvelope({ ...env, nonce: "nonce-4", subject: "leak" }, now)).errors).toContain("plaintext-field");
  });
});
