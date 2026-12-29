/**
 * Pluggable, strictly fail-closed outbound mail adapter.
 *
 * Supports:
 * (a) Encrypted Awai-to-Awai relay envelope (client-side X25519 sealed before POST)
 * (b) Provider bridge (Resend / SES / SMTP bridge / Gmail API) strictly fail-closed
 *     when unconfigured or missing credentials.
 *
 * Never fakes "sent": unconfigured or failed dispatches retain the draft locally
 * and return an honest status.
 */

import { b64url, sealMailBundle } from "./crypto.ts";
import { DEFAULT_RELAY_BASE_URL, validateRelayBaseUrl } from "./relayClient.ts";

export type OutboundProviderKind =
  | "none"
  | "awai-relay-encrypted"
  | "resend"
  | "ses"
  | "smtp-bridge"
  | "gmail-api";

export interface OutboundConfig {
  readonly provider: OutboundProviderKind;
  readonly relayBaseUrl?: string;
  readonly inboxId?: string;
  readonly senderAddress?: string;
  readonly bearerKey?: string;
  readonly bridgeEndpoint?: string;
  readonly apiCredential?: string;
  readonly gmailBridgeConnected?: boolean;
  readonly gmailAccountHint?: string;
}

export interface OutboundDraftInput {
  readonly draftId: string;
  readonly to: readonly string[];
  readonly cc?: readonly string[];
  readonly subject: string;
  readonly text: string;
  readonly html?: string;
  readonly replyTo?: string;
  readonly recipientPubB64url?: string;
  readonly recipientId?: string;
  readonly ito?: unknown;
  readonly consentGranted: boolean;
}

export type OutboundSendResult =
  | {
      readonly ok: true;
      readonly sent: true;
      readonly status: "accepted";
      readonly provider: OutboundProviderKind;
      readonly messageId: string;
      readonly envelopeId?: string;
      readonly ciphertextCid?: string;
      readonly sentAt: string;
    }
  | {
      readonly ok: false;
      readonly sent: false;
      readonly status: "queued_unconfigured" | "queued_consent_required" | "failed";
      readonly provider: OutboundProviderKind;
      readonly reason: string;
      readonly draftRetained: true;
      readonly detail: string;
    };

export interface OutboundProviderStatus {
  readonly provider: OutboundProviderKind;
  readonly configured: boolean;
  readonly canSend: boolean;
  readonly gmailConnected: boolean;
  readonly labelJa: string;
  readonly missingRequirements: readonly string[];
}

const SECRET_SUBSTRINGS = [
  "re_",
  "whsec_",
  "ya29.",
  "sk-",
  "ghp_",
  "-----BEGIN",
  "MC4CAQAwBQYDK2VwBCIE",
];

const PROVIDER_LABELS: Record<OutboundProviderKind, string> = {
  none: "未設定（下書きのみ）",
  "awai-relay-encrypted": "Awai暗号化リレー",
  resend: "Resend連携",
  ses: "SES連携",
  "smtp-bridge": "SMTPブリッジ",
  "gmail-api": "Gmail API",
};

export function assertReceiptSecretFree(value: unknown): boolean {
  let serialized: string;
  try {
    serialized = JSON.stringify(value) ?? "";
  } catch {
    return false;
  }
  return SECRET_SUBSTRINGS.every((pattern) => !serialized.includes(pattern));
}

export function getOutboundProviderStatus(
  config: OutboundConfig,
  opts?: { allowLoopbackForTest?: boolean },
): OutboundProviderStatus {
  const missing: string[] = [];
  const gmailConnected = config.gmailBridgeConnected === true && Boolean(config.apiCredential?.trim());

  if (config.provider === "none") {
    return {
      provider: "none",
      configured: false,
      canSend: false,
      gmailConnected: false,
      labelJa: PROVIDER_LABELS.none,
      missingRequirements: ["provider"],
    };
  }

  if (config.provider === "awai-relay-encrypted") {
    const relayCheck = validateRelayBaseUrl(config.relayBaseUrl ?? DEFAULT_RELAY_BASE_URL, opts);
    if (!relayCheck.ok) missing.push("relayBaseUrl");
    if (!config.inboxId?.trim()) missing.push("inboxId");
    if (!config.senderAddress?.trim()) missing.push("senderAddress");
    if (!config.bearerKey?.trim()) missing.push("bearerKey");
    return {
      provider: config.provider,
      configured: missing.length === 0,
      canSend: missing.length === 0,
      gmailConnected: false,
      labelJa: missing.length === 0 ? PROVIDER_LABELS[config.provider] : `${PROVIDER_LABELS[config.provider]}（未設定）`,
      missingRequirements: missing,
    };
  }

  const endpointCheck = validateRelayBaseUrl(config.bridgeEndpoint ?? "", opts);
  if (!endpointCheck.ok) missing.push("bridgeEndpoint");
  if (!config.apiCredential?.trim()) missing.push("apiCredential");
  if (config.provider === "gmail-api" && config.gmailBridgeConnected !== true) {
    missing.push("gmailBridgeConnected");
  }

  return {
    provider: config.provider,
    configured: missing.length === 0,
    canSend: missing.length === 0,
    gmailConnected,
    labelJa: missing.length === 0 ? PROVIDER_LABELS[config.provider] : `${PROVIDER_LABELS[config.provider]}（未設定）`,
    missingRequirements: missing,
  };
}

function buildMimeText(from: string, draft: OutboundDraftInput, sentAt: string): string {
  const headers = [
    `From: ${from}`,
    `To: ${draft.to.join(", ")}`,
    ...(draft.cc?.length ? [`Cc: ${draft.cc.join(", ")}`] : []),
    `Subject: ${draft.subject}`,
    `Date: ${sentAt}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    draft.text,
  ];
  return headers.join("\r\n");
}

function queued(
  provider: OutboundProviderKind,
  status: "queued_unconfigured" | "queued_consent_required",
  reason: string,
  detail: string,
): OutboundSendResult {
  return {
    ok: false,
    sent: false,
    status,
    provider,
    reason,
    draftRetained: true,
    detail,
  };
}

export async function sendOutboundMail(
  config: OutboundConfig,
  draft: OutboundDraftInput,
  opts?: { fetchImpl?: typeof fetch; allowLoopbackForTest?: boolean },
): Promise<OutboundSendResult> {
  const recipients = draft.to.map((addr) => addr.trim()).filter(Boolean);
  if (recipients.length === 0) {
    return {
      ok: false,
      sent: false,
      status: "failed",
      provider: config.provider,
      reason: "missing-recipient",
      draftRetained: true,
      detail: "宛先メールアドレスを入力してください。",
    };
  }
  if (!draft.subject.trim() && !draft.text.trim()) {
    return {
      ok: false,
      sent: false,
      status: "failed",
      provider: config.provider,
      reason: "empty-message",
      draftRetained: true,
      detail: "件名または本文を入力してください。",
    };
  }
  if (draft.consentGranted !== true) {
    return queued(
      config.provider,
      "queued_consent_required",
      "consent-required",
      "外部への確認が未完了のため、下書きとして端末に残しました。",
    );
  }

  const readiness = getOutboundProviderStatus(config, opts);
  if (!readiness.configured) {
    return queued(
      config.provider,
      "queued_unconfigured",
      `unconfigured:${readiness.missingRequirements.join(",")}`,
      "プロバイダ認証情報が未設定のため、外部へは出さず下書きとして端末に残しました。",
    );
  }

  const fetchFn = opts?.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== "function") {
    return {
      ok: false,
      sent: false,
      status: "failed",
      provider: config.provider,
      reason: "fetch-unavailable",
      draftRetained: true,
      detail: "通信機能が利用できないため、下書きとして保持しました。",
    };
  }

  const sentAt = new Date().toISOString();

  if (config.provider === "awai-relay-encrypted") {
    if (!draft.recipientPubB64url?.trim()) {
      return queued(
        config.provider,
        "queued_unconfigured",
        "missing-recipient-pubkey",
        "相手の X25519 公開鍵が未設定のため、暗号化エンベロープを作成せず下書きに残しました。",
      );
    }
    const relayCheck = validateRelayBaseUrl(config.relayBaseUrl ?? DEFAULT_RELAY_BASE_URL, opts);
    if (!relayCheck.ok || !relayCheck.url) {
      return queued(config.provider, "queued_unconfigured", "invalid-relay-url", relayCheck.reason ?? "Invalid relay URL");
    }
    const senderAddress = config.senderAddress!.trim();
    const inboxId = config.inboxId!.trim();
    const rawMime = new TextEncoder().encode(buildMimeText(senderAddress, draft, sentAt));
    const sealed = await sealMailBundle({
      inboxId,
      rawBytes: rawMime,
      parts: {
        from: senderAddress,
        to: recipients,
        cc: draft.cc,
        subject: draft.subject,
        date: sentAt,
        text: draft.text,
        html: draft.html ?? null,
      },
      recipientId: draft.recipientId?.trim() || recipients[0]!,
      recipientPubB64url: draft.recipientPubB64url.trim(),
      receivedAt: sentAt,
      from: senderAddress,
      to: recipients[0]!,
      custody: "self",
    });

    try {
      const res = await fetchFn(`${relayCheck.url}/v1/inboxes/${encodeURIComponent(inboxId)}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${config.bearerKey!.trim()}`,
        },
        body: JSON.stringify({
          mode: "encrypted-envelope",
          address: senderAddress,
          to: recipients,
          cc: draft.cc ?? [],
          replyTo: draft.replyTo,
          ito: draft.ito,
          envelope: sealed.envelope,
          raw: sealed.rawChunks.map(b64url),
          parsed: sealed.parsedChunks.map(b64url),
          cid: sealed.cid,
          ciphertext_digest: sealed.ciphertextDigest,
        }),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; message_id?: string; id?: string; error?: string } | null;
      if ((res.status === 200 || res.status === 202) && body?.ok === true) {
        const result: OutboundSendResult = {
          ok: true,
          sent: true,
          status: "accepted",
          provider: config.provider,
          messageId: String(body.message_id ?? body.id ?? sealed.wireIndex.id),
          envelopeId: sealed.envelope.raw["envelope/id"],
          ciphertextCid: sealed.cid,
          sentAt,
        };
        if (!assertReceiptSecretFree(result)) {
          return {
            ok: false,
            sent: false,
            status: "failed",
            provider: config.provider,
            reason: "secret-leak-blocked",
            draftRetained: true,
            detail: "応答に秘密情報パターンを検知したため破棄しました。",
          };
        }
        return result;
      }
      return {
        ok: false,
        sent: false,
        status: "failed",
        provider: config.provider,
        reason: body?.error ?? `http-${res.status}`,
        draftRetained: true,
        detail: `リレーが受理しませんでした（HTTP ${res.status}）。下書きは保持しています。`,
      };
    } catch {
      return {
        ok: false,
        sent: false,
        status: "failed",
        provider: config.provider,
        reason: "network-error",
        draftRetained: true,
        detail: "リレーに接続できませんでした。下書きは保持しています。",
      };
    }
  }

  const endpointCheck = validateRelayBaseUrl(config.bridgeEndpoint ?? "", opts);
  if (!endpointCheck.ok || !endpointCheck.url) {
    return queued(config.provider, "queued_unconfigured", "invalid-bridge-url", endpointCheck.reason ?? "Invalid bridge URL");
  }

  try {
    const res = await fetchFn(endpointCheck.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${config.apiCredential!.trim()}`,
      },
      body: JSON.stringify({
        provider: config.provider,
        draftId: draft.draftId,
        to: recipients,
        cc: draft.cc ?? [],
        subject: draft.subject,
        text: draft.text,
        ...(draft.html ? { html: draft.html } : {}),
        ...(draft.replyTo ? { replyTo: draft.replyTo } : {}),
      }),
    });
    const body = (await res.json().catch(() => null)) as { ok?: boolean; message_id?: string; id?: string; error?: string } | null;
    const messageId = body?.message_id ?? body?.id;
    if (res.ok && body?.ok !== false && typeof messageId === "string" && messageId.length > 0) {
      const result: OutboundSendResult = {
        ok: true,
        sent: true,
        status: "accepted",
        provider: config.provider,
        messageId,
        sentAt,
      };
      if (!assertReceiptSecretFree(result)) {
        return {
          ok: false,
          sent: false,
          status: "failed",
          provider: config.provider,
          reason: "secret-leak-blocked",
          draftRetained: true,
          detail: "応答に秘密情報パターンを検知したため破棄しました。",
        };
      }
      return result;
    }
    return {
      ok: false,
      sent: false,
      status: "failed",
      provider: config.provider,
      reason: body?.error ?? `http-${res.status}`,
      draftRetained: true,
      detail: `プロバイダが受理しませんでした（HTTP ${res.status}）。下書きは保持しています。`,
    };
  } catch {
    return {
      ok: false,
      sent: false,
      status: "failed",
      provider: config.provider,
      reason: "network-error",
      draftRetained: true,
      detail: "プロバイダブリッジに接続できませんでした。下書きは保持しています。",
    };
  }
}
