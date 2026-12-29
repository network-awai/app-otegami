/**
 * Client-side zero-access X25519 sealed-box decryption, sealing, and Ed25519
 * verification for Otegami (pure WebCrypto, zero Node-only APIs).
 *
 * Byte-compatible with cloud-itonami/app-itonami-mail-relay PR #30
 * (0438c7a35c5a482ef87f88c8ca07413c810fbb11):
 * - inbound-worker/src/seal.ts (envelope.seal / mail-relay.seal)
 * - inbound-worker/src/store.ts (mail-relay.store.v1, CIDv1 raw sha2-256)
 * - inbound-worker/src/mailbox-ops.ts (private key parsing, digest & zero-leak checks)
 * - src/mail_relay/{root_auth,ito,p2p}.cljk (Ed25519 did:key, receipts, P2P envelopes)
 *
 * ADR-0093: Private keys stay strictly in memory as non-extractable CryptoKeys,
 * are never written to localStorage/sessionStorage, and never appear in errors or logs.
 */

import { asMap, kw, kwOf, parseEdn, toEdn, type EdnMap } from "./edn.ts";

export const STORE_SCHEMA = "mail-relay.store.v1";
export const INBOUND_ENVELOPE_SCHEMA = "awai-email-inbound.v1";
export const P2P_ENVELOPE_SCHEMA = "itonami.mail.p2p-envelope.v1";
export const RECEIPT_SCHEMA = "mail-relay.receipt.v1";
export const CID_COVERS = "ciphertext" as const;
export const CHUNK_BYTES = 1024 * 1024;
export const ENVELOPE_VERSION = 1;
export const P2P_MAX_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const X25519_PKCS8_PREFIX = new Uint8Array([
  0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06,
  0x03, 0x2b, 0x65, 0x6e, 0x04, 0x22, 0x04, 0x20,
]);
const X25519_MULTICODEC = new Uint8Array([0xec, 0x01]);
const ED25519_MULTICODEC = new Uint8Array([0xed, 0x01]);
const B58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const B58_INDEX = new Map<string, number>([...B58_ALPHABET].map((ch, i) => [ch, i]));
const B32_ALPHABET = "abcdefghijklmnopqrstuvwxyz234567";
const STRICT_B64URL_RE = /^[A-Za-z0-9_-]+$/;
const STRICT_HEX_RE = /^[0-9a-fA-F]+$/;
const SHA256_HEX_RE = /^[0-9a-f]{64}$/;

const FORBIDDEN_P2P_PLAINTEXT_KEYS = new Set([
  "subject",
  "text",
  "html",
  "body",
  "attachments",
  "headers",
  "message",
  ":subject",
  ":text",
  ":html",
  ":body",
  ":attachments",
  ":headers",
  ":message",
]);

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder("utf-8", { fatal: false });

export interface EnvelopeRecipient {
  readonly "recipient/id": string;
  readonly "recipient/kind": string;
  readonly "recipient/pub": string;
  readonly "recipient/ephemeral-pub": string;
  readonly "recipient/iv": string;
  readonly "recipient/wrapped": string;
}

export interface EnvelopeDescriptor {
  readonly "envelope/id": string;
  readonly "envelope/version": number;
  readonly "envelope/alg": string;
  readonly "envelope/kdf": string;
  readonly "envelope/kem": string;
  readonly "envelope/chunk-bytes": number;
  readonly "envelope/chunks": number;
  readonly "envelope/nonce-epoch": number;
  readonly "envelope/recipients": readonly EnvelopeRecipient[];
}

export interface EnvelopeBundle {
  readonly raw: EnvelopeDescriptor;
  readonly parsed: EnvelopeDescriptor;
  readonly schema?: string;
  readonly custody?: string;
  readonly cidCovers?: string;
  readonly storeSchema?: string;
}

export interface SealedRawResult {
  readonly envelope: EnvelopeDescriptor;
  readonly chunks: Uint8Array[];
}

export interface RelayReceipt {
  readonly type: string;
  readonly root: string;
  readonly from: string;
  readonly to: string;
  readonly msg: string;
  readonly at: number;
  readonly relay: string;
  readonly sig: string;
}

export interface RelayWireIndex {
  readonly id: string;
  readonly inbox: string;
  readonly from: string;
  readonly to: string;
  readonly persona?: string | null;
  readonly received_at: string;
  readonly size: number;
  readonly spf?: string | null;
  readonly dkim?: string | null;
  readonly dmarc?: string | null;
  readonly signals?: readonly string[];
  readonly ciphertext_digest: string;
  readonly cid: string | null;
  readonly pinned?: boolean;
  readonly custody?: string | null;
  readonly sealed: boolean;
  readonly receipt?: RelayReceipt | null;
}

export interface SealedMailParts {
  readonly from?: string | null;
  readonly to?: readonly string[];
  readonly cc?: readonly string[];
  readonly subject?: string | null;
  readonly messageId?: string | null;
  readonly date?: string | null;
  readonly text?: string | null;
  readonly html?: string | null;
  readonly headers?: Readonly<Record<string, string>>;
  readonly spf?: string | null;
  readonly dkim?: string | null;
  readonly dmarc?: string | null;
  readonly attachments?: readonly {
    readonly filename: string;
    readonly contentType: string;
    readonly size: number;
    readonly bytesBase64?: string | null;
    readonly body?: string | null;
    readonly cid?: string | null;
    readonly ciphertextSha256?: string | null;
  }[];
}

export interface SealedMailBundleInput {
  readonly envelope?: EnvelopeBundle;
  readonly envelopeJson?: string;
  readonly raw?: readonly (string | Uint8Array)[];
  readonly parsed?: readonly (string | Uint8Array)[];
  readonly rawChunks?: readonly Uint8Array[];
  readonly parsedChunks?: readonly Uint8Array[];
  readonly index?: RelayWireIndex | string;
  readonly indexEdnText?: string;
}

export interface GeneratedX25519Keypair {
  readonly pubRaw: Uint8Array;
  readonly pubB64url: string;
  readonly pkcs8: Uint8Array;
  readonly didKey: string;
  readonly pubFingerprint: string;
}

export type KeyUnlockSource = "manual" | "kagitaba" | "webcrypto";

export interface UnlockedKeyInfo {
  readonly pubB64url: string;
  readonly didKey: string;
  readonly pubFingerprint: string;
  readonly shortFingerprint: string;
  readonly source: KeyUnlockSource;
  readonly unlockedAt: string;
}

export interface KagitabaKeyBridge {
  revealPrivateKey(): Promise<string | Uint8Array>;
}

export interface DecryptedAttachment {
  readonly filename: string;
  readonly contentType: string;
  readonly size: number;
  readonly bytes: Uint8Array | null;
  readonly body: string | null;
  readonly cid: string | null;
  readonly ciphertextSha256: string | null;
}

export interface ReceiptVerification {
  readonly present: boolean;
  readonly valid: boolean;
  readonly trustedRelay: boolean | null;
  readonly relayDid?: string;
  readonly reason?: string;
}

export interface DecryptedMailRecord {
  readonly id: string;
  readonly inbox: string;
  readonly envelopeId: string;
  readonly parsedEnvelopeId: string;
  readonly recipientId: string;
  readonly recipientPubFingerprint: string;
  readonly custody: string;
  readonly from: string;
  readonly to: readonly string[];
  readonly cc: readonly string[];
  readonly subject: string;
  readonly messageId: string | null;
  readonly date: string | null;
  readonly receivedAt: string;
  readonly text: string;
  readonly html: string | null;
  readonly headers: Readonly<Record<string, string>>;
  readonly spf: string | null;
  readonly dkim: string | null;
  readonly dmarc: string | null;
  readonly signals: readonly string[];
  readonly attachments: readonly DecryptedAttachment[];
  readonly rawPlaintextBytes: number;
  readonly rawChunksCount: number;
  readonly parsedChunksCount: number;
  readonly plaintextDigest: string;
  readonly ciphertextDigest: string;
  readonly cid: string;
  readonly indexChecked: boolean;
  readonly zeroLeakageChecked: boolean;
  readonly receiptVerification: ReceiptVerification;
  readonly rawPlaintext?: Uint8Array;
}

export interface P2pMailEnvelope {
  readonly schema: string;
  readonly id: string;
  readonly sender: string;
  readonly recipient: string;
  readonly ciphertextCid: string;
  readonly createdAt: number;
  readonly expiresAt: number;
  readonly nonce: string;
  readonly signature: string;
  readonly [extra: string]: unknown;
}

export interface P2pVerifyResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly replayKey?: string;
  readonly ciphertextCid?: string;
}

function asBufferSource(bytes: Uint8Array): BufferSource {
  return bytes as unknown as BufferSource;
}

function subtle(): SubtleCrypto {
  const s = globalThis.crypto?.subtle;
  if (!s) throw new Error("WebCrypto subtle API is unavailable");
  return s;
}

export function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

export function zeroBytes(bytes: Uint8Array | undefined | null): void {
  if (!bytes) return;
  bytes.fill(0);
}

export function encodeBase64(bytes: Uint8Array): string {
  let bin = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + step)));
  }
  return btoa(bin);
}

export function b64url(bytes: Uint8Array): string {
  return encodeBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unb64url(s: string): Uint8Array {
  if (typeof s !== "string" || s.length === 0) {
    throw new Error("Empty base64url input");
  }
  let normalized = s.replace(/-/g, "+").replace(/_/g, "/");
  const pad = (4 - (normalized.length % 4)) % 4;
  normalized += "=".repeat(pad);
  const bin = atob(normalized);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function decodeStrictB64url(s: string): Uint8Array {
  if (typeof s !== "string" || s.length === 0 || !STRICT_B64URL_RE.test(s)) {
    throw new Error("Invalid base64url encoding");
  }
  if (s.length % 4 === 1) throw new Error("Invalid base64url length");
  const out = unb64url(s);
  if (b64url(out) !== s) throw new Error("Non-canonical base64url encoding");
  return out;
}

export function decodeStandardOrUrlBase64(s: string): Uint8Array {
  const clean = s.replace(/\s+/g, "");
  if (clean.length === 0 || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(clean)) {
    throw new Error("Invalid base64 input");
  }
  const normalized = clean.replace(/-/g, "+").replace(/_/g, "/");
  const pad = (4 - (normalized.length % 4)) % 4;
  const bin = atob(normalized + "=".repeat(pad));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function decodeHexBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0 || !STRICT_HEX_RE.test(hex)) {
    throw new Error("Invalid hex input");
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function base58Encode(bytes: Uint8Array): string {
  const digits: number[] = [0];
  for (const b of bytes) {
    let carry = b;
    for (let i = 0; i < digits.length; i++) {
      const x = digits[i]! * 256 + carry;
      digits[i] = x % 58;
      carry = Math.floor(x / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  let leadingZeros = 0;
  for (const b of bytes) {
    if (b === 0) leadingZeros++;
    else break;
  }
  let out = "1".repeat(leadingZeros);
  for (let i = digits.length - 1; i >= 0; i--) out += B58_ALPHABET[digits[i]!]!;
  return out;
}

export function base58Decode(s: string): Uint8Array | null {
  if (typeof s !== "string" || s.length === 0) return null;
  const acc: number[] = [0];
  for (const ch of s) {
    const val = B58_INDEX.get(ch);
    if (val === undefined) return null;
    let carry = val;
    for (let i = 0; i < acc.length; i++) {
      const x = acc[i]! * 58 + carry;
      acc[i] = x & 0xff;
      carry = x >> 8;
    }
    while (carry > 0) {
      acc.push(carry & 0xff);
      carry >>= 8;
    }
  }
  let leading = 0;
  for (const ch of s) {
    if (ch === "1") leading++;
    else break;
  }
  const out = new Uint8Array(leading + acc.length);
  for (let i = 0; i < acc.length; i++) {
    out[leading + i] = acc[acc.length - 1 - i]!;
  }
  return out;
}

function base32Lower(bytes: Uint8Array): string {
  let out = "";
  let buffer = 0;
  let bits = 0;
  for (const b of bytes) {
    buffer = (buffer << 8) | b;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += B32_ALPHABET[(buffer >> bits) & 31]!;
    }
  }
  if (bits > 0) out += B32_ALPHABET[(buffer << (5 - bits)) & 31]!;
  return out;
}

export async function sha256Hex(data: Uint8Array): Promise<string> {
  const digest = await subtle().digest("SHA-256", asBufferSource(data));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function shortDigest(plaintextDigestHex: string): string {
  return plaintextDigestHex.slice(0, 16);
}

export function cidForDigest(hexDigest: string): string | null {
  if (!SHA256_HEX_RE.test(hexDigest)) return null;
  const bytes = new Uint8Array(4 + 32);
  bytes[0] = 0x01;
  bytes[1] = 0x55;
  bytes[2] = 0x12;
  bytes[3] = 0x20;
  for (let i = 0; i < hexDigest.length; i += 2) {
    bytes[4 + i / 2] = Number.parseInt(hexDigest.slice(i, i + 2), 16);
  }
  return `b${base32Lower(bytes)}`;
}

export function x25519DidKey(pubRaw32: Uint8Array): string {
  if (pubRaw32.length !== 32) throw new Error("X25519 public key must be 32 bytes");
  return `did:key:z${base58Encode(concatBytes([X25519_MULTICODEC, pubRaw32]))}`;
}

export function ed25519DidKey(pubRaw32: Uint8Array): string {
  if (pubRaw32.length !== 32) throw new Error("Ed25519 public key must be 32 bytes");
  return `did:key:z${base58Encode(concatBytes([ED25519_MULTICODEC, pubRaw32]))}`;
}

export function parseEd25519DidKey(did: string): Uint8Array | null {
  if (typeof did !== "string" || !did.startsWith("did:key:z")) return null;
  const decoded = base58Decode(did.slice("did:key:z".length));
  if (!decoded || decoded.length !== 34) return null;
  if (decoded[0] !== ED25519_MULTICODEC[0] || decoded[1] !== ED25519_MULTICODEC[1]) {
    return null;
  }
  return decoded.slice(2);
}

export function chunkNonce(epoch: number, index: number): Uint8Array {
  const out = new Uint8Array(12);
  const view = new DataView(out.buffer);
  view.setUint32(0, epoch, false);
  view.setUint32(4, Math.floor(index / 4294967296), false);
  view.setUint32(8, index % 4294967296, false);
  return out;
}

export function chunkAad(id: string, epoch: number, index: number, chunks: number): string {
  return `kotoba/envelope|${ENVELOPE_VERSION}|${id}|${epoch}|${index}|${chunks}`;
}

export function wrapAad(id: string, recipientId: string): string {
  return `kotoba/envelope/wrap|${ENVELOPE_VERSION}|${id}|${recipientId}`;
}

async function hmacSha256(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await subtle().importKey("raw", asBufferSource(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await subtle().sign("HMAC", k, asBufferSource(data));
  return new Uint8Array(sig);
}

export async function hkdfSha256(
  salt: Uint8Array | null,
  ikm: Uint8Array,
  info: Uint8Array,
  length: number,
): Promise<Uint8Array> {
  const safeSalt = salt && salt.length > 0 ? salt : new Uint8Array(32);
  const prk = await hmacSha256(safeSalt, ikm);
  const blocks: Uint8Array[] = [];
  let prev: Uint8Array = new Uint8Array(0);
  let done = 0;
  let counter = 1;
  while (done < length) {
    const input = new Uint8Array(prev.length + info.length + 1);
    input.set(prev, 0);
    input.set(info, prev.length);
    input[input.length - 1] = counter;
    prev = await hmacSha256(prk, input);
    blocks.push(prev);
    done += prev.length;
    counter++;
  }
  const out = new Uint8Array(length);
  let off = 0;
  for (const b of blocks) {
    if (off >= length) break;
    out.set(b.subarray(0, Math.min(b.length, length - off)), off);
    off += b.length;
  }
  return out;
}

async function gcmEncrypt(rawKey: Uint8Array, iv: Uint8Array, plaintext: Uint8Array, aad: Uint8Array): Promise<Uint8Array> {
  const key = await subtle().importKey("raw", asBufferSource(rawKey), { name: "AES-GCM" }, false, ["encrypt"]);
  const ct = await subtle().encrypt(
    { name: "AES-GCM", iv: asBufferSource(iv), additionalData: asBufferSource(aad) },
    key,
    asBufferSource(plaintext),
  );
  return new Uint8Array(ct);
}

async function gcmDecrypt(rawKey: Uint8Array, iv: Uint8Array, ciphertext: Uint8Array, aad: Uint8Array): Promise<Uint8Array> {
  const key = await subtle().importKey("raw", asBufferSource(rawKey), { name: "AES-GCM" }, false, ["decrypt"]);
  const pt = await subtle().decrypt(
    { name: "AES-GCM", iv: asBufferSource(iv), additionalData: asBufferSource(aad) },
    key,
    asBufferSource(ciphertext),
  );
  return new Uint8Array(pt);
}

function splitChunks(data: Uint8Array, size: number): Uint8Array[] {
  if (data.length === 0) return [new Uint8Array(0)];
  const out: Uint8Array[] = [];
  for (let i = 0; i < data.length; i += size) {
    out.push(data.subarray(i, Math.min(data.length, i + size)));
  }
  return out;
}

function wrapRawX25519Pkcs8(raw32: Uint8Array): Uint8Array {
  if (raw32.length !== 32) throw new Error("X25519 private scalar must be 32 bytes");
  return concatBytes([X25519_PKCS8_PREFIX, raw32]);
}

function normalizePkcs8Bytes(bytes: Uint8Array): Uint8Array {
  if (bytes.length === 32) return wrapRawX25519Pkcs8(bytes);
  if (bytes.length === 48) {
    if (!bytesEqual(bytes.subarray(0, 16), X25519_PKCS8_PREFIX)) {
      throw new Error("Unsupported PKCS#8 header (expected X25519)");
    }
    return new Uint8Array(bytes);
  }
  throw new Error("Unsupported X25519 private key length");
}

/**
 * Parses an X25519 private key into normalized 48-byte PKCS#8 DER bytes.
 * Never includes raw input or key bytes in thrown error messages (ADR-0093).
 */
export function parseX25519PrivateKeyInput(input: string | Uint8Array): Uint8Array {
  if (input instanceof Uint8Array) {
    if (input.length === 32 || input.length === 48) {
      return normalizePkcs8Bytes(input);
    }
    return parseX25519PrivateKeyInput(utf8Decoder.decode(input));
  }
  if (typeof input !== "string") {
    throw new Error("Private key input must be string or bytes");
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    throw new Error("Private key input is empty");
  }

  if (trimmed.startsWith("{")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error("Invalid JWK private key JSON");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid JWK private key object");
    }
    const jwk = parsed as Record<string, unknown>;
    if (jwk.kty !== "OKP" || jwk.crv !== "X25519" || typeof jwk.d !== "string") {
      throw new Error("JWK must be OKP/X25519 with private scalar");
    }
    const scalar = decodeStrictB64url(jwk.d);
    try {
      if (scalar.length !== 32) throw new Error("JWK X25519 scalar must be 32 bytes");
      return wrapRawX25519Pkcs8(scalar);
    } finally {
      zeroBytes(scalar);
    }
  }

  if (trimmed.includes("-----BEGIN")) {
    const match = /-----BEGIN PRIVATE KEY-----([\s\S]+?)-----END PRIVATE KEY-----/.exec(trimmed);
    if (!match || !match[1]) throw new Error("Unsupported PEM private key format");
    const der = decodeStandardOrUrlBase64(match[1]);
    try {
      return normalizePkcs8Bytes(der);
    } finally {
      zeroBytes(der);
    }
  }

  if ((trimmed.length === 64 || trimmed.length === 96) && STRICT_HEX_RE.test(trimmed)) {
    const raw = decodeHexBytes(trimmed);
    try {
      return normalizePkcs8Bytes(raw);
    } finally {
      zeroBytes(raw);
    }
  }

  const decoded = decodeStandardOrUrlBase64(trimmed);
  try {
    return normalizePkcs8Bytes(decoded);
  } finally {
    zeroBytes(decoded);
  }
}

/**
 * Pure WebCrypto RFC 7748 public key derivation: X25519(priv, basepoint=9).
 * Works in both browsers and Node 24 without node:crypto.
 */
export async function deriveX25519PublicFromPrivateKey(privateKey: CryptoKey): Promise<Uint8Array> {
  const basepoint = new Uint8Array(32);
  basepoint[0] = 9;
  const bpKey = await subtle().importKey("raw", asBufferSource(basepoint), { name: "X25519" }, false, []);
  const bits = await subtle().deriveBits({ name: "X25519", public: bpKey }, privateKey, 256);
  return new Uint8Array(bits);
}

export async function generateX25519Keypair(): Promise<GeneratedX25519Keypair> {
  const kp = (await subtle().generateKey({ name: "X25519" }, true, ["deriveBits"])) as CryptoKeyPair;
  const pubRaw = new Uint8Array(await subtle().exportKey("raw", kp.publicKey));
  const pkcs8 = new Uint8Array(await subtle().exportKey("pkcs8", kp.privateKey));
  const pubB64url = b64url(pubRaw);
  const didKey = x25519DidKey(pubRaw);
  const pubFingerprint = `sha256:${await sha256Hex(pubRaw)}`;
  return { pubRaw, pubB64url, pkcs8, didKey, pubFingerprint };
}

export function objectIdFor(inbox: string, receivedAt: string, shortId: string): string {
  return `mail:${inbox}:${receivedAt}:${shortId}`;
}

export async function sealRawEnvelope(
  objectId: string,
  raw: Uint8Array,
  recipientId: string,
  recipientPubB64url: string,
  chunkBytes: number = CHUNK_BYTES,
): Promise<SealedRawResult> {
  const recipientPub = decodeStrictB64url(recipientPubB64url);
  if (recipientPub.length !== 32) {
    throw new Error("Recipient X25519 public key must be 32 bytes");
  }
  const recipientKey = await subtle().importKey("raw", asBufferSource(recipientPub), { name: "X25519" }, false, []);
  const chunks = splitChunks(raw, chunkBytes);
  const contentKey = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const eph = (await subtle().generateKey({ name: "X25519" }, true, ["deriveBits"])) as CryptoKeyPair;
  const ephPub = new Uint8Array(await subtle().exportKey("raw", eph.publicKey));
  const shared = new Uint8Array(await subtle().deriveBits({ name: "X25519", public: recipientKey }, eph.privateKey, 256));
  const infoBase = utf8Encoder.encode("kotoba/envelope/v1 wrap");
  const info = new Uint8Array(infoBase.length + 64);
  info.set(infoBase, 0);
  info.set(ephPub, infoBase.length);
  info.set(recipientPub, infoBase.length + 32);
  const wrapKey = await hkdfSha256(null, shared, info, 32);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const wrapped = await gcmEncrypt(wrapKey, iv, contentKey, utf8Encoder.encode(wrapAad(objectId, recipientId)));
  const sealed: Uint8Array[] = [];
  for (let i = 0; i < chunks.length; i++) {
    sealed.push(
      await gcmEncrypt(contentKey, chunkNonce(0, i), chunks[i]!, utf8Encoder.encode(chunkAad(objectId, 0, i, chunks.length))),
    );
  }
  zeroBytes(shared);
  zeroBytes(wrapKey);
  zeroBytes(contentKey);

  const envelope: EnvelopeDescriptor = {
    "envelope/id": objectId,
    "envelope/version": ENVELOPE_VERSION,
    "envelope/alg": "aes-256-gcm",
    "envelope/kdf": "hkdf-sha256",
    "envelope/kem": "x25519",
    "envelope/chunk-bytes": chunkBytes,
    "envelope/chunks": chunks.length,
    "envelope/nonce-epoch": 0,
    "envelope/recipients": [
      {
        "recipient/id": recipientId,
        "recipient/kind": "did",
        "recipient/pub": b64url(recipientPub),
        "recipient/ephemeral-pub": b64url(ephPub),
        "recipient/iv": b64url(iv),
        "recipient/wrapped": b64url(wrapped),
      },
    ],
  };
  return { envelope, chunks: sealed };
}

function partsToEdnMap(parts: SealedMailParts): Record<string, unknown> {
  const attachments = (parts.attachments ?? []).map((a) => ({
    ":filename": a.filename,
    ":content-type": a.contentType,
    ":size": a.size,
    ":bytes": a.bytesBase64 ?? null,
    ":body": a.body ?? null,
    ...(a.cid ? { ":cid": a.cid } : {}),
    ...(a.ciphertextSha256 ? { ":ciphertext-sha256": a.ciphertextSha256 } : {}),
  }));
  return {
    ":from": parts.from ?? null,
    ":to": [...(parts.to ?? [])],
    ":cc": [...(parts.cc ?? [])],
    ":subject": parts.subject ?? null,
    ":message-id": parts.messageId ?? null,
    ":date": parts.date ?? null,
    ":text": parts.text ?? null,
    ":html": parts.html ?? null,
    ":headers": { ...(parts.headers ?? {}) },
    ":spf": parts.spf ? kw(parts.spf) : null,
    ":dkim": parts.dkim ? kw(parts.dkim) : null,
    ":dmarc": parts.dmarc ? kw(parts.dmarc) : null,
    ":attachments": attachments,
  };
}

export async function sealMailBundle(opts: {
  inboxId: string;
  rawBytes: Uint8Array;
  parts: SealedMailParts;
  recipientId: string;
  recipientPubB64url: string;
  receivedAt?: string;
  from?: string;
  to?: string;
  persona?: string | null;
  spf?: string | null;
  dkim?: string | null;
  dmarc?: string | null;
  signals?: readonly string[];
  custody?: "self" | "server";
  chunkBytes?: number;
}): Promise<{
  envelope: EnvelopeBundle;
  envelopeJson: string;
  rawChunks: Uint8Array[];
  parsedChunks: Uint8Array[];
  indexEdn: string;
  wireIndex: RelayWireIndex;
  plaintextDigest: string;
  ciphertextDigest: string;
  cid: string;
}> {
  const receivedAt = opts.receivedAt ?? new Date().toISOString();
  const plaintextDigest = await sha256Hex(opts.rawBytes);
  const shortId = shortDigest(plaintextDigest);
  const objectId = objectIdFor(opts.inboxId, receivedAt, shortId);
  const chunkBytes = opts.chunkBytes ?? CHUNK_BYTES;
  const rawSealed = await sealRawEnvelope(`${objectId}:raw`, opts.rawBytes, opts.recipientId, opts.recipientPubB64url, chunkBytes);
  const parsedPayload = {
    ":mail-relay.store/schema": STORE_SCHEMA,
    ":mail-relay.store/parts": partsToEdnMap(opts.parts),
    ":mail-relay.store/plaintext-digest": plaintextDigest,
  };
  const parsedBytes = utf8Encoder.encode(toEdn(parsedPayload));
  const parsedSealed = await sealRawEnvelope(`${objectId}:parsed`, parsedBytes, opts.recipientId, opts.recipientPubB64url, chunkBytes);
  const ciphertextDigest = await sha256Hex(concatBytes(rawSealed.chunks));
  const cid = cidForDigest(ciphertextDigest);
  if (!cid) throw new Error("Failed to compute ciphertext CID");
  const custody = opts.custody ?? "self";
  const envelope: EnvelopeBundle = {
    raw: rawSealed.envelope,
    parsed: parsedSealed.envelope,
    schema: INBOUND_ENVELOPE_SCHEMA,
    custody,
    cidCovers: CID_COVERS,
    storeSchema: STORE_SCHEMA,
  };
  const envelopeJson = JSON.stringify(envelope);
  const wireIndex: RelayWireIndex = {
    id: shortId,
    inbox: opts.inboxId,
    from: opts.from ?? opts.parts.from ?? "",
    to: opts.to ?? opts.parts.to?.[0] ?? "",
    persona: opts.persona ?? null,
    received_at: receivedAt,
    size: opts.rawBytes.length,
    spf: opts.spf ?? opts.parts.spf ?? null,
    dkim: opts.dkim ?? opts.parts.dkim ?? null,
    dmarc: opts.dmarc ?? opts.parts.dmarc ?? null,
    signals: [...(opts.signals ?? [])],
    ciphertext_digest: ciphertextDigest,
    cid,
    pinned: false,
    custody,
    sealed: true,
  };
  const indexEdn = toEdn({
    ":mail/id": wireIndex.id,
    ":mail/inbox": wireIndex.inbox,
    ":mail/envelope-from": wireIndex.from,
    ":mail/envelope-to": wireIndex.to,
    ":mail/persona": wireIndex.persona,
    ":mail/received-at": wireIndex.received_at,
    ":mail/size": wireIndex.size,
    ":mail/spf": wireIndex.spf ? kw(wireIndex.spf) : null,
    ":mail/dkim": wireIndex.dkim ? kw(wireIndex.dkim) : null,
    ":mail/dmarc": wireIndex.dmarc ? kw(wireIndex.dmarc) : null,
    ":mail/signals": [...(wireIndex.signals ?? [])],
    ":mail/ciphertext-digest": wireIndex.ciphertext_digest,
    ":mail/cid": wireIndex.cid,
    ":mail/custody": kw(custody),
    ":mail/sealed": true,
  });
  return {
    envelope,
    envelopeJson,
    rawChunks: rawSealed.chunks,
    parsedChunks: parsedSealed.chunks,
    indexEdn,
    wireIndex,
    plaintextDigest,
    ciphertextDigest,
    cid,
  };
}

function validateEnvelopeDescriptor(env: EnvelopeDescriptor): void {
  if (env["envelope/version"] !== ENVELOPE_VERSION) {
    throw new Error("Unsupported envelope version");
  }
  if (env["envelope/alg"] !== "aes-256-gcm") {
    throw new Error("Unsupported envelope cipher");
  }
  if (env["envelope/kdf"] !== "hkdf-sha256") {
    throw new Error("Unsupported envelope KDF");
  }
  if (env["envelope/kem"] !== "x25519") {
    throw new Error("Unsupported envelope KEM");
  }
  if (!Number.isSafeInteger(env["envelope/nonce-epoch"]) || env["envelope/nonce-epoch"] < 0) {
    throw new Error("Invalid envelope nonce epoch");
  }
  if (!Number.isSafeInteger(env["envelope/chunks"]) || env["envelope/chunks"] < 1) {
    throw new Error("Invalid envelope chunk count");
  }
  if (!Array.isArray(env["envelope/recipients"]) || env["envelope/recipients"].length === 0) {
    throw new Error("Envelope contains no recipients");
  }
}

/**
 * In-memory, fail-closed client X25519 keystore (ADR-0093).
 * Stores only a non-extractable WebCrypto CryptoKey in private memory fields.
 */
export class ClientKeystore {
  #privateKey: CryptoKey | null = null;
  #info: UnlockedKeyInfo | null = null;

  get status(): "locked" | "unlocked" {
    return this.#privateKey ? "unlocked" : "locked";
  }

  get info(): UnlockedKeyInfo | null {
    return this.#info;
  }

  async unlock(input: string | Uint8Array, source: KeyUnlockSource = "manual"): Promise<UnlockedKeyInfo> {
    let pkcs8: Uint8Array | undefined;
    try {
      pkcs8 = parseX25519PrivateKeyInput(input);
      const privKey = await subtle().importKey("pkcs8", asBufferSource(pkcs8), { name: "X25519" }, false, ["deriveBits"]);
      const pubRaw = await deriveX25519PublicFromPrivateKey(privKey);
      const pubB64url = b64url(pubRaw);
      const didKey = x25519DidKey(pubRaw);
      const pubFingerprint = `sha256:${await sha256Hex(pubRaw)}`;
      const shortFingerprint = pubFingerprint.slice(0, 19);
      const info: UnlockedKeyInfo = {
        pubB64url,
        didKey,
        pubFingerprint,
        shortFingerprint,
        source,
        unlockedAt: new Date().toISOString(),
      };
      this.#privateKey = privKey;
      this.#info = info;
      return info;
    } finally {
      zeroBytes(pkcs8);
    }
  }

  async unlockFromKagitaba(bridge: KagitabaKeyBridge): Promise<UnlockedKeyInfo> {
    const raw = await bridge.revealPrivateKey();
    try {
      return await this.unlock(raw, "kagitaba");
    } finally {
      if (raw instanceof Uint8Array) zeroBytes(raw);
    }
  }

  lock(): void {
    this.#privateKey = null;
    this.#info = null;
  }

  async openRawEnvelope(
    envelope: EnvelopeDescriptor,
    sealedChunks: readonly Uint8Array[],
    recipientId?: string,
  ): Promise<Uint8Array> {
    const privKey = this.#privateKey;
    const info = this.#info;
    if (!privKey || !info) {
      throw new Error("Keystore is locked");
    }
    validateEnvelopeDescriptor(envelope);
    const recipients = envelope["envelope/recipients"];
    const entry = recipientId
      ? recipients.find((r) => r["recipient/id"] === recipientId)
      : recipients.find((r) => r["recipient/pub"] === info.pubB64url);
    if (!entry) {
      throw new Error("No envelope recipient matches unlocked key");
    }
    if (entry["recipient/pub"] !== info.pubB64url) {
      throw new Error("Unlocked key does not match recipient public key");
    }
    const total = envelope["envelope/chunks"];
    if (sealedChunks.length !== total) {
      throw new Error("Chunk count mismatch");
    }
    const epoch = envelope["envelope/nonce-epoch"];
    const ephPub = unb64url(entry["recipient/ephemeral-pub"]);
    const recipPub = unb64url(entry["recipient/pub"]);
    if (ephPub.length !== 32 || recipPub.length !== 32) {
      throw new Error("Invalid X25519 key length in envelope");
    }
    const ephKey = await subtle().importKey("raw", asBufferSource(ephPub), { name: "X25519" }, false, []);
    const shared = new Uint8Array(await subtle().deriveBits({ name: "X25519", public: ephKey }, privKey, 256));
    const infoBase = utf8Encoder.encode("kotoba/envelope/v1 wrap");
    const hkdfInfo = new Uint8Array(infoBase.length + 64);
    hkdfInfo.set(infoBase, 0);
    hkdfInfo.set(ephPub, infoBase.length);
    hkdfInfo.set(recipPub, infoBase.length + 32);
    const wrapKey = await hkdfSha256(null, shared, hkdfInfo, 32);
    let contentKey: Uint8Array | undefined;
    try {
      const iv = unb64url(entry["recipient/iv"]);
      const wrapped = unb64url(entry["recipient/wrapped"]);
      contentKey = await gcmDecrypt(wrapKey, iv, wrapped, utf8Encoder.encode(wrapAad(envelope["envelope/id"], entry["recipient/id"])));
      const parts: Uint8Array[] = [];
      for (let i = 0; i < total; i++) {
        parts.push(
          await gcmDecrypt(contentKey, chunkNonce(epoch, i), sealedChunks[i]!, utf8Encoder.encode(chunkAad(envelope["envelope/id"], epoch, i, total))),
        );
      }
      return concatBytes(parts);
    } finally {
      zeroBytes(shared);
      zeroBytes(wrapKey);
      zeroBytes(contentKey);
    }
  }
}

function normalizeChunks(chunks: readonly (string | Uint8Array)[] | undefined): Uint8Array[] {
  if (!chunks) return [];
  return chunks.map((item) => (item instanceof Uint8Array ? item : decodeStandardOrUrlBase64(item)));
}

function containsSubsequence(haystack: Uint8Array, needle: Uint8Array): boolean {
  if (needle.length === 0 || needle.length > haystack.length) return false;
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return true;
  }
  return false;
}

function collectLeakageMarkers(parts: EdnMap | null, extra?: readonly string[]): string[] {
  const markers = new Set<string>();
  const add = (val: unknown) => {
    if (typeof val !== "string") return;
    const trimmed = val.trim();
    if (trimmed.length >= 4) markers.add(trimmed);
  };
  if (parts) {
    add(parts[":subject"]);
    add(parts[":text"]);
    add(parts[":html"]);
  }
  for (const m of extra ?? []) {
    if (typeof m === "string" && m.trim().length > 0) markers.add(m.trim());
  }
  return [...markers];
}

function parseWireIndexFromEdn(ednText: string): RelayWireIndex {
  const idx = asMap(parseEdn(ednText));
  if (!idx) throw new Error("Clear index is not a valid EDN map");
  const receiptRaw = asMap(idx[":mail/receipt"]);
  const receipt: RelayReceipt | null = receiptRaw
    ? {
        type: String(receiptRaw.type ?? ""),
        root: String(receiptRaw.root ?? ""),
        from: String(receiptRaw.from ?? ""),
        to: String(receiptRaw.to ?? ""),
        msg: String(receiptRaw.msg ?? ""),
        at: Number(receiptRaw.at ?? 0),
        relay: String(receiptRaw.relay ?? ""),
        sig: String(receiptRaw.sig ?? ""),
      }
    : null;
  return {
    id: String(idx[":mail/id"] ?? ""),
    inbox: String(idx[":mail/inbox"] ?? ""),
    from: String(idx[":mail/envelope-from"] ?? ""),
    to: String(idx[":mail/envelope-to"] ?? ""),
    persona: idx[":mail/persona"] ? String(idx[":mail/persona"]) : null,
    received_at: String(idx[":mail/received-at"] ?? ""),
    size: Number(idx[":mail/size"] ?? -1),
    spf: kwOf(idx[":mail/spf"]),
    dkim: kwOf(idx[":mail/dkim"]),
    dmarc: kwOf(idx[":mail/dmarc"]),
    signals: Array.isArray(idx[":mail/signals"]) ? idx[":mail/signals"].map((s) => kwOf(s) ?? String(s)) : [],
    ciphertext_digest: String(idx[":mail/ciphertext-digest"] ?? ""),
    cid: idx[":mail/cid"] ? String(idx[":mail/cid"]) : null,
    custody: kwOf(idx[":mail/custody"]),
    sealed: idx[":mail/sealed"] === true,
    receipt,
  };
}

function stringMap(value: unknown): Record<string, string> {
  const map = asMap(value);
  if (!map) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(map)) {
    if (v !== null && v !== undefined) out[k.toLowerCase()] = String(v);
  }
  return out;
}

function parseAttachments(raw: unknown): DecryptedAttachment[] {
  if (!Array.isArray(raw)) return [];
  const out: DecryptedAttachment[] = [];
  for (const item of raw) {
    const m = asMap(item);
    if (!m) continue;
    const rawBytes = typeof m[":bytes"] === "string" && m[":bytes"].length > 0 ? decodeStandardOrUrlBase64(m[":bytes"]) : null;
    out.push({
      filename: typeof m[":filename"] === "string" ? m[":filename"] : "attachment.bin",
      contentType: typeof m[":content-type"] === "string" ? m[":content-type"] : "application/octet-stream",
      size: typeof m[":size"] === "number" ? m[":size"] : rawBytes?.length ?? 0,
      bytes: rawBytes,
      body: typeof m[":body"] === "string" ? m[":body"] : null,
      cid: typeof m[":cid"] === "string" ? m[":cid"] : null,
      ciphertextSha256: typeof m[":ciphertext-sha256"] === "string" ? m[":ciphertext-sha256"] : null,
    });
  }
  return out;
}

export async function verifyEd25519Signature(didKey: string, signatureB64: string, message: string): Promise<boolean> {
  try {
    const pub = parseEd25519DidKey(didKey);
    if (!pub) return false;
    const sig = decodeStandardOrUrlBase64(signatureB64);
    if (sig.length !== 64) return false;
    const key = await subtle().importKey("raw", asBufferSource(pub), { name: "Ed25519" }, false, ["verify"]);
    return await subtle().verify({ name: "Ed25519" }, key, asBufferSource(sig), asBufferSource(utf8Encoder.encode(message)));
  } catch {
    return false;
  }
}

export function relayReceiptMessage(receipt: RelayReceipt): string {
  return `${RECEIPT_SCHEMA}\n${receipt.root}\n${receipt.from}\n${receipt.to}\n${receipt.msg}\n${receipt.at}`;
}

export async function verifyRelayReceipt(
  receipt: RelayReceipt | null | undefined,
  trustedRelayDids?: ReadonlySet<string>,
): Promise<ReceiptVerification> {
  if (!receipt) return { present: false, valid: false, trustedRelay: null };
  if (
    receipt.type !== "mail/receipt" ||
    !receipt.root ||
    !receipt.from ||
    !receipt.to ||
    !receipt.msg ||
    !Number.isFinite(receipt.at) ||
    !receipt.relay ||
    !receipt.sig
  ) {
    return { present: true, valid: false, trustedRelay: false, relayDid: receipt.relay || undefined, reason: "malformed-receipt" };
  }
  const trusted = trustedRelayDids ? trustedRelayDids.has(receipt.relay) : null;
  const sigValid = await verifyEd25519Signature(receipt.relay, receipt.sig, relayReceiptMessage(receipt));
  if (!sigValid) {
    return { present: true, valid: false, trustedRelay: trusted, relayDid: receipt.relay, reason: "bad-signature" };
  }
  if (trusted === false) {
    return { present: true, valid: false, trustedRelay: false, relayDid: receipt.relay, reason: "untrusted-relay" };
  }
  return { present: true, valid: true, trustedRelay: trusted, relayDid: receipt.relay };
}

export function p2pSigningMessage(envelope: P2pMailEnvelope): string {
  return toEdn([
    envelope.schema,
    envelope.id,
    envelope.sender,
    envelope.recipient,
    envelope.ciphertextCid,
    envelope.createdAt,
    envelope.expiresAt,
    envelope.nonce,
  ]);
}

export async function verifyP2pEnvelope(
  envelope: P2pMailEnvelope,
  nowMs: number = Date.now(),
  seenReplayKeys?: Set<string>,
): Promise<P2pVerifyResult> {
  const errors: string[] = [];
  if (envelope.schema !== P2P_ENVELOPE_SCHEMA) errors.push("wrong-schema");
  if (!envelope.id || typeof envelope.id !== "string") errors.push("missing-id");
  if (!envelope.sender || typeof envelope.sender !== "string") errors.push("missing-sender");
  if (!envelope.recipient || typeof envelope.recipient !== "string") errors.push("missing-recipient");
  if (!envelope.ciphertextCid || typeof envelope.ciphertextCid !== "string") errors.push("missing-ciphertext-cid");
  if (!envelope.nonce || typeof envelope.nonce !== "string") errors.push("missing-nonce");
  if (typeof envelope.createdAt !== "number" || !Number.isFinite(envelope.createdAt)) errors.push("missing-created-at");
  if (typeof envelope.expiresAt !== "number" || !Number.isFinite(envelope.expiresAt)) errors.push("missing-expires-at");
  if (Number.isFinite(envelope.expiresAt) && envelope.expiresAt <= nowMs) errors.push("expired");
  if (
    Number.isFinite(envelope.createdAt) &&
    Number.isFinite(envelope.expiresAt) &&
    envelope.expiresAt - envelope.createdAt > P2P_MAX_TTL_MS
  ) {
    errors.push("ttl-too-long");
  }
  for (const key of Object.keys(envelope)) {
    if (FORBIDDEN_P2P_PLAINTEXT_KEYS.has(key.toLowerCase())) {
      errors.push("plaintext-field");
      break;
    }
  }
  const replayKey = `${envelope.recipient}:${envelope.nonce}`;
  if (seenReplayKeys && seenReplayKeys.has(replayKey)) {
    errors.push("replay-nonce");
  }
  if (errors.length > 0) return { ok: false, errors };

  const sigOk = await verifyEd25519Signature(envelope.sender, envelope.signature, p2pSigningMessage(envelope));
  if (!sigOk) return { ok: false, errors: ["bad-signature"] };
  seenReplayKeys?.add(replayKey);
  return { ok: true, errors: [], replayKey, ciphertextCid: envelope.ciphertextCid };
}

function parseEnvelopeInbox(envelopeId: string): { inbox: string; receivedAt: string } {
  // mail:<inbox>:<receivedAt>:<shortDigest>:raw
  const withoutPrefix = envelopeId.startsWith("mail:") ? envelopeId.slice(5) : envelopeId;
  const firstColon = withoutPrefix.indexOf(":");
  if (firstColon <= 0) return { inbox: "", receivedAt: "" };
  const inbox = withoutPrefix.slice(0, firstColon);
  const rest = withoutPrefix.slice(firstColon + 1).replace(/:(?:raw|parsed)$/, "");
  const lastColon = rest.lastIndexOf(":");
  const receivedAt = lastColon > 0 ? rest.slice(0, lastColon) : "";
  return { inbox, receivedAt };
}

export async function decryptSealedMailBundle(
  bundle: SealedMailBundleInput,
  keystoreOrKey: ClientKeystore | string | Uint8Array,
  opts?: {
    recipientId?: string;
    forbiddenPlaintextMarkers?: readonly string[];
    trustedRelayDids?: ReadonlySet<string>;
    requireValidReceipt?: boolean;
    includeRawPlaintext?: boolean;
  },
): Promise<DecryptedMailRecord> {
  const envelopeJson = bundle.envelopeJson ?? (bundle.envelope ? JSON.stringify(bundle.envelope) : "");
  let envelopeObj: EnvelopeBundle;
  if (bundle.envelope) {
    envelopeObj = bundle.envelope;
  } else if (bundle.envelopeJson) {
    try {
      envelopeObj = JSON.parse(bundle.envelopeJson) as EnvelopeBundle;
    } catch {
      throw new Error("Invalid envelope.json");
    }
  } else {
    throw new Error("Missing envelope descriptor");
  }
  if (!envelopeObj.raw || !envelopeObj.parsed) {
    throw new Error("Envelope must include raw and parsed descriptors");
  }

  const rawChunks = bundle.rawChunks ? [...bundle.rawChunks] : normalizeChunks(bundle.raw);
  const parsedChunks = bundle.parsedChunks ? [...bundle.parsedChunks] : normalizeChunks(bundle.parsed);

  let tempKeystore: ClientKeystore | null = null;
  const keystore =
    keystoreOrKey instanceof ClientKeystore ? keystoreOrKey : (tempKeystore = new ClientKeystore());
  try {
    if (tempKeystore) {
      await tempKeystore.unlock(keystoreOrKey as string | Uint8Array, "manual");
    }
    const info = keystore.info;
    if (!info) throw new Error("Keystore is locked");

    const recipients = envelopeObj.raw["envelope/recipients"];
    if (!Array.isArray(recipients) || recipients.length === 0) {
      throw new Error("Envelope contains no recipients");
    }
    let recipientId: string;
    if (opts?.recipientId) {
      recipientId = opts.recipientId;
      const target = recipients.find((r) => r["recipient/id"] === recipientId);
      if (!target) throw new Error("Specified recipient ID not found in envelope");
      if (target["recipient/pub"] !== info.pubB64url) {
        throw new Error("Private key does not match recipient public key");
      }
    } else {
      const match = recipients.find((r) => r["recipient/pub"] === info.pubB64url);
      if (!match) throw new Error("No envelope recipient matches unlocked key");
      recipientId = match["recipient/id"];
    }

    const rawPlaintext = await keystore.openRawEnvelope(envelopeObj.raw, rawChunks, recipientId);
    const parsedBytes = await keystore.openRawEnvelope(envelopeObj.parsed, parsedChunks, recipientId);
    const parsedEdnText = utf8Decoder.decode(parsedBytes);
    const parsedPayload = asMap(parseEdn(parsedEdnText));
    if (!parsedPayload) throw new Error("Decrypted parsed payload is not an EDN map");
    if (parsedPayload[":mail-relay.store/schema"] !== STORE_SCHEMA) {
      throw new Error("Unexpected sealed payload schema");
    }

    const expectedPlaintextDigest = parsedPayload[":mail-relay.store/plaintext-digest"];
    if (typeof expectedPlaintextDigest !== "string" || !SHA256_HEX_RE.test(expectedPlaintextDigest)) {
      throw new Error("Missing or invalid plaintext-digest inside sealed parsed payload");
    }
    const actualPlaintextDigest = await sha256Hex(rawPlaintext);
    if (actualPlaintextDigest !== expectedPlaintextDigest) {
      throw new Error("plaintext-digest-mismatch");
    }

    const shortId = shortDigest(actualPlaintextDigest);
    const envelopeId = envelopeObj.raw["envelope/id"];
    const parsedEnvelopeId = envelopeObj.parsed["envelope/id"];
    if (
      typeof envelopeId !== "string" ||
      (!envelopeId.endsWith(`:${shortId}:raw`) && !envelopeId.endsWith(`:${shortId}`))
    ) {
      throw new Error("envelope-id-digest-mismatch");
    }
    if (
      typeof parsedEnvelopeId !== "string" ||
      (!parsedEnvelopeId.endsWith(`:${shortId}:parsed`) && !parsedEnvelopeId.endsWith(`:${shortId}`))
    ) {
      throw new Error("parsed-envelope-id-digest-mismatch");
    }

    const actualCiphertextDigest = await sha256Hex(concatBytes(rawChunks));
    const expectedCid = cidForDigest(actualCiphertextDigest);
    if (!expectedCid) throw new Error("Failed to compute CID from ciphertext digest");

    const indexText = typeof bundle.index === "string" ? bundle.index : bundle.indexEdnText;
    const wireIndex =
      bundle.index && typeof bundle.index !== "string"
        ? bundle.index
        : indexText
          ? parseWireIndexFromEdn(indexText)
          : null;

    let custody = envelopeObj.custody ?? "self";
    let indexChecked = false;
    if (wireIndex) {
      indexChecked = true;
      if (wireIndex.sealed !== true) throw new Error("index-not-marked-sealed");
      if (wireIndex.id !== shortId) throw new Error("index-id-mismatch");
      if (wireIndex.size !== rawPlaintext.length) throw new Error("index-size-mismatch");
      if (wireIndex.ciphertext_digest !== actualCiphertextDigest) {
        throw new Error("index-ciphertext-digest-mismatch");
      }
      if (wireIndex.cid !== expectedCid) throw new Error("index-cid-mismatch");
      if (wireIndex.custody) custody = wireIndex.custody;
    }

    const parts = asMap(parsedPayload[":mail-relay.store/parts"]);
    const markers = collectLeakageMarkers(parts, opts?.forbiddenPlaintextMarkers);
    for (const marker of markers) {
      const markerBytes = utf8Encoder.encode(marker);
      if (envelopeJson.includes(marker)) {
        throw new Error("plaintext-leakage-detected:envelope");
      }
      if (indexText && indexText.includes(marker)) {
        throw new Error("plaintext-leakage-detected:index");
      }
      for (let i = 0; i < rawChunks.length; i++) {
        if (containsSubsequence(rawChunks[i]!, markerBytes)) {
          throw new Error(`plaintext-leakage-detected:raw-chunk-${i}`);
        }
      }
      for (let i = 0; i < parsedChunks.length; i++) {
        if (containsSubsequence(parsedChunks[i]!, markerBytes)) {
          throw new Error(`plaintext-leakage-detected:parsed-chunk-${i}`);
        }
      }
    }

    const receiptVerification = await verifyRelayReceipt(wireIndex?.receipt, opts?.trustedRelayDids);
    if (opts?.requireValidReceipt && wireIndex?.receipt && !receiptVerification.valid) {
      throw new Error(`receipt-verification-failed:${receiptVerification.reason ?? "invalid"}`);
    }

    const envMeta = parseEnvelopeInbox(envelopeId);
    const toList = Array.isArray(parts?.[":to"])
      ? parts[":to"].map(String)
      : wireIndex?.to
        ? [wireIndex.to]
        : [];
    const ccList = Array.isArray(parts?.[":cc"]) ? parts[":cc"].map(String) : [];
    const fromAddr =
      typeof parts?.[":from"] === "string" && parts[":from"].length > 0
        ? parts[":from"]
        : wireIndex?.from ?? "";
    const subject = typeof parts?.[":subject"] === "string" ? parts[":subject"] : "";
    const text = typeof parts?.[":text"] === "string" ? parts[":text"] : "";
    const html = typeof parts?.[":html"] === "string" ? parts[":html"] : null;
    const date = typeof parts?.[":date"] === "string" ? parts[":date"] : null;
    const messageId = typeof parts?.[":message-id"] === "string" ? parts[":message-id"] : null;
    const headers = stringMap(parts?.[":headers"]);
    const spf = kwOf(parts?.[":spf"]) ?? wireIndex?.spf ?? null;
    const dkim = kwOf(parts?.[":dkim"]) ?? wireIndex?.dkim ?? null;
    const dmarc = kwOf(parts?.[":dmarc"]) ?? wireIndex?.dmarc ?? null;
    const attachments = parseAttachments(parts?.[":attachments"]);

    return {
      id: shortId,
      inbox: wireIndex?.inbox || envMeta.inbox,
      envelopeId,
      parsedEnvelopeId,
      recipientId,
      recipientPubFingerprint: info.pubFingerprint,
      custody,
      from: fromAddr,
      to: toList,
      cc: ccList,
      subject,
      messageId,
      date,
      receivedAt: wireIndex?.received_at || envMeta.receivedAt || date || "",
      text,
      html,
      headers,
      spf,
      dkim,
      dmarc,
      signals: [...(wireIndex?.signals ?? [])],
      attachments,
      rawPlaintextBytes: rawPlaintext.length,
      rawChunksCount: rawChunks.length,
      parsedChunksCount: parsedChunks.length,
      plaintextDigest: actualPlaintextDigest,
      ciphertextDigest: actualCiphertextDigest,
      cid: expectedCid,
      indexChecked,
      zeroLeakageChecked: true,
      receiptVerification,
      ...(opts?.includeRawPlaintext ? { rawPlaintext } : {}),
    };
  } finally {
    tempKeystore?.lock();
  }
}
