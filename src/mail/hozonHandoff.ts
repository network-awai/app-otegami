/**
 * Encrypted attachment handoff contract to network-awai/app-hozon (Awai Drive).
 *
 * Aligns with:
 * - app-hozon EncryptedFileRecord (encryptedRecordId, ciphertextSizeBytes, ciphertextSha256)
 * - Awai Shell host v1 OPEN_OBJECT intent (AwaiShellPlugin.kt SAFE primaryKey regex)
 *
 * Zero plaintext attachment bytes ever leave in the handoff object.
 */

import {
  cidForDigest,
  concatBytes,
  encodeBase64,
  sealRawEnvelope,
  sha256Hex,
  type EnvelopeDescriptor,
} from "./crypto.ts";
import { createAwaiShell, type AwaiShell, type OpenTarget } from "../osdk/awaiShell.ts";

export const HOZON_HANDOFF_SCHEMA = "awai.hozon.attachment-handoff.v1";
export const HOZON_APP_ID = "network.awai.hozon";
export const HOZON_INTENT_ACTION = "network.awai.intent.action.OPEN_OBJECT";
export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;

const MIME_RE = /^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/i;
const SAFE_KEY_RE = /^[A-Za-z0-9._:@-]{1,160}$/;

export interface HozonAttachmentPlainInput {
  readonly kind: "plaintext-to-seal";
  readonly filename: string;
  readonly mimeType: string;
  readonly plaintextBytes: Uint8Array;
  readonly recipientId: string;
  readonly recipientPubB64url: string;
  readonly sourceMessageId: string;
  readonly sourceInboxId: string;
}

export interface HozonAttachmentPreSealedInput {
  readonly kind: "pre-sealed";
  readonly filename: string;
  readonly mimeType: string;
  readonly plaintextSizeBytes: number;
  readonly envelope: EnvelopeDescriptor;
  readonly sealedChunks: readonly Uint8Array[];
  readonly sourceMessageId: string;
  readonly sourceInboxId: string;
}

export type HozonAttachmentInput = HozonAttachmentPlainInput | HozonAttachmentPreSealedInput;

export interface HozonAttachmentHandoff {
  readonly schema: typeof HOZON_HANDOFF_SCHEMA;
  readonly targetApp: typeof HOZON_APP_ID;
  readonly intentAction: typeof HOZON_INTENT_ACTION;
  readonly openTarget: OpenTarget;
  readonly encryptedBlob: {
    readonly encryptedRecordId: string;
    readonly ciphertextSha256: string;
    readonly ciphertextSizeBytes: number;
    readonly cid: string;
    readonly envelopeId: string;
    readonly chunkCount: number;
    readonly alg: "aes-256-gcm";
    readonly kem: "x25519";
    readonly kdf: "hkdf-sha256";
    readonly envelope: EnvelopeDescriptor;
    readonly chunksBase64: readonly string[];
  };
  readonly metadata: {
    readonly filename: string;
    readonly mimeType: string;
    readonly plaintextSizeBytes: number;
    readonly sourceMessageId: string;
    readonly sourceInboxId: string;
  };
  readonly zeroPlaintextLeak: true;
}

export type HozonDispatchResult =
  | { readonly ok: true; readonly mode: "android-open-object" | "web-handoff-ready"; readonly handoff: HozonAttachmentHandoff }
  | { readonly ok: false; readonly mode: "android-open-object"; readonly reason: string; readonly handoff: HozonAttachmentHandoff };

export function sanitizeAttachmentFilename(raw: string): { ok: true; filename: string } | { ok: false; reason: string } {
  const filename = (raw ?? "").trim();
  if (!filename) return { ok: false, reason: "empty-filename" };
  if (filename.length > 255) return { ok: false, reason: "filename-too-long" };
  if (filename.includes("/") || filename.includes("\\") || filename.includes("..")) {
    return { ok: false, reason: "path-traversal-rejected" };
  }
  for (let i = 0; i < filename.length; i++) {
    const code = filename.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return { ok: false, reason: "control-char-rejected" };
  }
  return { ok: true, filename };
}

export async function prepareHozonAttachmentHandoff(input: HozonAttachmentInput): Promise<HozonAttachmentHandoff> {
  const nameCheck = sanitizeAttachmentFilename(input.filename);
  if (!nameCheck.ok) throw new Error(`Invalid attachment filename: ${nameCheck.reason}`);
  if (!MIME_RE.test(input.mimeType.trim())) {
    throw new Error("Invalid attachment MIME type");
  }

  let envelope: EnvelopeDescriptor;
  let sealedChunks: Uint8Array[];
  let plaintextSizeBytes: number;

  if (input.kind === "plaintext-to-seal") {
    plaintextSizeBytes = input.plaintextBytes.length;
    if (plaintextSizeBytes > MAX_ATTACHMENT_BYTES) {
      throw new Error("Attachment exceeds 25 MiB limit");
    }
    const objectId = `hozon-att:${input.sourceInboxId}:${input.sourceMessageId}:${nameCheck.filename}`;
    const sealed = await sealRawEnvelope(objectId, input.plaintextBytes, input.recipientId, input.recipientPubB64url);
    envelope = sealed.envelope;
    sealedChunks = sealed.chunks;
  } else {
    plaintextSizeBytes = input.plaintextSizeBytes;
    if (plaintextSizeBytes < 0 || plaintextSizeBytes > MAX_ATTACHMENT_BYTES) {
      throw new Error("Attachment exceeds 25 MiB limit");
    }
    if (input.sealedChunks.length === 0 || input.sealedChunks.length !== input.envelope["envelope/chunks"]) {
      throw new Error("Pre-sealed chunk count mismatch");
    }
    envelope = input.envelope;
    sealedChunks = [...input.sealedChunks];
  }

  const combinedCiphertext = concatBytes(sealedChunks);
  if (combinedCiphertext.length === 0) {
    throw new Error("Encrypted attachment ciphertext is empty");
  }
  const ciphertextSha256 = await sha256Hex(combinedCiphertext);
  const cid = cidForDigest(ciphertextSha256);
  if (!cid) throw new Error("Failed to derive CID for encrypted attachment");

  const encryptedRecordId = `enc-att-${ciphertextSha256.slice(0, 16)}`;
  if (!SAFE_KEY_RE.test(encryptedRecordId)) {
    throw new Error("Generated Hozon record ID failed safety check");
  }

  const openTarget: OpenTarget = {
    app: "hozon",
    objectType: "EncryptedFileRecord",
    primaryKey: encryptedRecordId,
    view: "import-attachment",
  };

  return {
    schema: HOZON_HANDOFF_SCHEMA,
    targetApp: HOZON_APP_ID,
    intentAction: HOZON_INTENT_ACTION,
    openTarget,
    encryptedBlob: {
      encryptedRecordId,
      ciphertextSha256,
      ciphertextSizeBytes: combinedCiphertext.length,
      cid,
      envelopeId: envelope["envelope/id"],
      chunkCount: sealedChunks.length,
      alg: "aes-256-gcm",
      kem: "x25519",
      kdf: "hkdf-sha256",
      envelope,
      chunksBase64: sealedChunks.map(encodeBase64),
    },
    metadata: {
      filename: nameCheck.filename,
      mimeType: input.mimeType.trim().toLowerCase(),
      plaintextSizeBytes,
      sourceMessageId: input.sourceMessageId,
      sourceInboxId: input.sourceInboxId,
    },
    zeroPlaintextLeak: true,
  };
}

export async function dispatchHozonAttachmentHandoff(
  handoff: HozonAttachmentHandoff,
  shell: AwaiShell = createAwaiShell(),
): Promise<HozonDispatchResult> {
  if (!shell.native) {
    return {
      ok: true,
      mode: "web-handoff-ready",
      handoff,
    };
  }
  const result = await shell.open(handoff.openTarget);
  if (!result.ok) {
    return {
      ok: false,
      mode: "android-open-object",
      reason: result.reason,
      handoff,
    };
  }
  return {
    ok: true,
    mode: "android-open-object",
    handoff,
  };
}
