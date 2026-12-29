/**
 * Fail-closed HTTP sync client for cloud-itonami/app-itonami-mail-relay.
 *
 * Matches live endpoints:
 * - GET /health -> awai-email-inbound status JSON
 * - GET /v1/dairi/channels -> dairi.mail-channel.v1 capability table
 * - GET /v1/inboxes/{inbox}/messages -> op-message-list (Bearer rk_...)
 * - GET /v1/inboxes/{inbox}/messages/{msg} -> op-message-get (encrypted raw + parsed chunks)
 *
 * Client-side threading & JMAP Email projection mirror mail-relay.worker
 * (501 threads-are-client-side) and mail-relay.jmap.
 */

import {
  ClientKeystore,
  decryptSealedMailBundle,
  type DecryptedMailRecord,
  type EnvelopeBundle,
  type RelayWireIndex,
} from "./crypto.ts";
import { classifyMailTriage, type TriageMetadata } from "./triage.ts";

export const DEFAULT_RELAY_BASE_URL = "https://relay.itonami.cloud";
const DEFAULT_TIMEOUT_MS = 5000;

export interface UrlValidationResult {
  readonly ok: boolean;
  readonly url?: string;
  readonly reason?: string;
}

export interface RelayHealthProbeResult {
  readonly status: "live" | "degraded" | "offline" | "error";
  readonly baseUrl: string;
  readonly statusCode: number | null;
  readonly latencyMs: number;
  readonly checkedAt: string;
  readonly service?: string;
  readonly checks?: { readonly directory: boolean; readonly mailStore: boolean };
  readonly allowedDomains?: readonly string[];
  readonly zeroAccess?: boolean;
  readonly corsSuspected?: boolean;
  readonly detail: string;
}

export interface DairiChannelsResult {
  readonly ok: boolean;
  readonly statusCode: number | null;
  readonly schema?: string;
  readonly capabilities?: readonly {
    readonly nouryoku: string;
    readonly jotai: string;
    readonly michi: string | null;
  }[];
  readonly detail: string;
}

export interface RelayAuthConfig {
  readonly baseUrl: string;
  readonly inboxId: string;
  readonly bearerKey: string;
}

export interface RelaySyncCursor {
  readonly nextCursor: string | null;
  readonly seenIds: readonly string[];
  readonly lastSyncedAt: string | null;
}

export interface RelayListResult {
  readonly ok: boolean;
  readonly code?: "invalid-url" | "missing-credentials" | "unauthorized" | "not-found" | "relay-error" | "offline";
  readonly statusCode: number | null;
  readonly messages: readonly RelayWireIndex[];
  readonly nextCursor: string | null;
  readonly detail: string;
}

export interface RelaySealedMessageWire {
  readonly ok: true;
  readonly index: RelayWireIndex;
  readonly envelope: EnvelopeBundle;
  readonly raw: readonly string[];
  readonly parsed: readonly string[];
}

export interface RelayFetchMessageResult {
  readonly ok: boolean;
  readonly code?: "invalid-url" | "missing-credentials" | "unauthorized" | "not-found" | "relay-error" | "offline" | "invalid-payload";
  readonly statusCode: number | null;
  readonly payload?: RelaySealedMessageWire;
  readonly detail: string;
}

export interface DecryptedMailView extends DecryptedMailRecord {
  readonly threadId: string;
  readonly isRead: boolean;
  readonly isDemo: boolean;
  readonly triage: TriageMetadata;
}

export interface ClientMailThread {
  readonly threadId: string;
  readonly subject: string;
  readonly messageIds: readonly string[];
  readonly messageCount: number;
  readonly lastActivityAt: string;
  readonly hasUnread: boolean;
  readonly isDemo: boolean;
  readonly categories: readonly string[];
}

export interface JmapEmailProjection {
  readonly id: string;
  readonly blobId: string;
  readonly threadId: string;
  readonly mailboxIds: Readonly<Record<string, boolean>>;
  readonly keywords: Readonly<Record<string, boolean>>;
  readonly from: readonly string[];
  readonly to: readonly string[];
  readonly cc: readonly string[];
  readonly subject: string;
  readonly receivedAt: string;
  readonly size: number;
}

export interface RelaySyncResult {
  readonly ok: boolean;
  readonly code?: "invalid-url" | "missing-credentials" | "keystore-locked" | "unauthorized" | "not-found" | "relay-error" | "offline";
  readonly syncedAt: string;
  readonly cursor: RelaySyncCursor;
  readonly indexCount: number;
  readonly messages: readonly DecryptedMailView[];
  readonly threads: readonly ClientMailThread[];
  readonly failures: readonly { readonly messageId: string; readonly reason: string }[];
  readonly detail: string;
}

export interface RelayRequestOptions {
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  readonly allowLoopbackForTest?: boolean;
}

function isBlockedPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "::" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }
  if (host.startsWith("127.") || host.startsWith("10.") || host.startsWith("169.254.") || host.startsWith("192.168.")) {
    return true;
  }
  const m172 = /^172\.(\d{1,3})\./.exec(host);
  if (m172) {
    const second = Number.parseInt(m172[1]!, 10);
    if (second >= 16 && second <= 31) return true;
  }
  if (host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:")) {
    return true;
  }
  return false;
}

function isGftdHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "gftd.jp" || host.endsWith(".gftd.jp") || host.includes(".gftd.");
}

export function validateRelayBaseUrl(raw: string, opts?: { allowLoopbackForTest?: boolean }): UrlValidationResult {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return { ok: false, reason: "Relay URL is empty" };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "Relay URL is malformed" };
  }
  if (isGftdHost(parsed.hostname)) {
    return { ok: false, reason: "Relay host is outside allowed boundary" };
  }
  const isLoopback = parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost" || parsed.hostname === "::1" || parsed.hostname === "[::1]";
  if (parsed.protocol !== "https:") {
    if (!(opts?.allowLoopbackForTest && isLoopback && parsed.protocol === "http:")) {
      return { ok: false, reason: "Relay URL must use HTTPS" };
    }
  }
  if (isBlockedPrivateHost(parsed.hostname) && !(opts?.allowLoopbackForTest && isLoopback)) {
    return { ok: false, reason: "Private or loopback relay hosts are blocked" };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Credentials must not be embedded in relay URL" };
  }
  const normalized = parsed.origin + parsed.pathname.replace(/\/+$/, "");
  return { ok: true, url: normalized };
}

async function fetchWithTimeout(url: string, init: RequestInit, opts?: RelayRequestOptions): Promise<Response> {
  const fetchFn = opts?.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== "function") throw new Error("fetch is unavailable");
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function probeRelayHealth(
  baseUrl: string = DEFAULT_RELAY_BASE_URL,
  opts?: RelayRequestOptions,
): Promise<RelayHealthProbeResult> {
  const checkedAt = new Date().toISOString();
  const started = Date.now();
  const valid = validateRelayBaseUrl(baseUrl, opts);
  if (!valid.ok || !valid.url) {
    return {
      status: "error",
      baseUrl,
      statusCode: null,
      latencyMs: 0,
      checkedAt,
      detail: valid.reason ?? "Invalid relay URL",
    };
  }
  try {
    const res = await fetchWithTimeout(
      `${valid.url}/health`,
      { method: "GET", headers: { Accept: "application/json" } },
      opts,
    );
    const latencyMs = Math.max(0, Date.now() - started);
    const body = (await res.json().catch(() => null)) as {
      ok?: unknown;
      service?: unknown;
      checks?: { directory?: unknown; mailStore?: unknown };
      allowedDomains?: unknown;
      zeroAccess?: unknown;
    } | null;

    if (!body || typeof body !== "object" || typeof body.ok !== "boolean") {
      return {
        status: "error",
        baseUrl: valid.url,
        statusCode: res.status,
        latencyMs,
        checkedAt,
        detail: `Unexpected health JSON (HTTP ${res.status})`,
      };
    }

    const checks =
      body.checks && typeof body.checks === "object"
        ? { directory: body.checks.directory === true, mailStore: body.checks.mailStore === true }
        : undefined;
    const allowedDomains = Array.isArray(body.allowedDomains)
      ? body.allowedDomains.filter((d): d is string => typeof d === "string")
      : undefined;
    const service = typeof body.service === "string" ? body.service : undefined;
    const zeroAccess = typeof body.zeroAccess === "boolean" ? body.zeroAccess : undefined;

    if (res.status === 200 && body.ok) {
      return {
        status: "live",
        baseUrl: valid.url,
        statusCode: res.status,
        latencyMs,
        checkedAt,
        service,
        checks,
        allowedDomains,
        zeroAccess,
        detail: `${service ?? "relay"} HTTP 200 (${latencyMs}ms)`,
      };
    }
    if (res.status === 503 || !body.ok) {
      return {
        status: "degraded",
        baseUrl: valid.url,
        statusCode: res.status,
        latencyMs,
        checkedAt,
        service,
        checks,
        allowedDomains,
        zeroAccess,
        detail: `HTTP ${res.status} (directory=${String(checks?.directory ?? false)}, mailStore=${String(checks?.mailStore ?? false)})`,
      };
    }
    return {
      status: "error",
      baseUrl: valid.url,
      statusCode: res.status,
      latencyMs,
      checkedAt,
      service,
      checks,
      allowedDomains,
      zeroAccess,
      detail: `Unexpected HTTP ${res.status}`,
    };
  } catch (err) {
    const latencyMs = Math.max(0, Date.now() - started);
    const isAbort = err instanceof Error && err.name === "AbortError";
    const corsSuspected = err instanceof TypeError && !isAbort;
    return {
      status: "offline",
      baseUrl: valid.url,
      statusCode: null,
      latencyMs,
      checkedAt,
      corsSuspected,
      detail: isAbort ? "timeout" : corsSuspected ? "network-or-cors" : "offline",
    };
  }
}

export async function probeRelayDairiChannels(
  baseUrl: string = DEFAULT_RELAY_BASE_URL,
  opts?: RelayRequestOptions,
): Promise<DairiChannelsResult> {
  const valid = validateRelayBaseUrl(baseUrl, opts);
  if (!valid.ok || !valid.url) {
    return { ok: false, statusCode: null, detail: valid.reason ?? "Invalid relay URL" };
  }
  try {
    const res = await fetchWithTimeout(
      `${valid.url}/v1/dairi/channels`,
      { method: "GET", headers: { Accept: "application/json" } },
      opts,
    );
    const body = (await res.json().catch(() => null)) as {
      ok?: boolean;
      schema?: string;
      capabilities?: Array<{ nouryoku: string; jotai: string; michi: string | null }>;
    } | null;
    if (!res.ok || !body?.ok) {
      return { ok: false, statusCode: res.status, detail: `HTTP ${res.status}` };
    }
    return {
      ok: true,
      statusCode: res.status,
      schema: body.schema,
      capabilities: body.capabilities,
      detail: `HTTP ${res.status}`,
    };
  } catch {
    return { ok: false, statusCode: null, detail: "offline" };
  }
}

export async function listInboxMessages(
  config: RelayAuthConfig,
  cursor?: RelaySyncCursor | null,
  opts?: RelayRequestOptions & { limit?: number },
): Promise<RelayListResult> {
  const valid = validateRelayBaseUrl(config.baseUrl, opts);
  if (!valid.ok || !valid.url) {
    return { ok: false, code: "invalid-url", statusCode: null, messages: [], nextCursor: null, detail: valid.reason ?? "Invalid URL" };
  }
  if (!config.inboxId.trim() || !config.bearerKey.trim()) {
    return {
      ok: false,
      code: "missing-credentials",
      statusCode: null,
      messages: [],
      nextCursor: null,
      detail: "inboxId and bearerKey are required",
    };
  }
  const params = new URLSearchParams();
  if (cursor?.nextCursor) params.set("cursor", cursor.nextCursor);
  if (opts?.limit && Number.isSafeInteger(opts.limit) && opts.limit > 0) {
    params.set("limit", String(opts.limit));
  }
  const qs = params.toString();
  const url = `${valid.url}/v1/inboxes/${encodeURIComponent(config.inboxId.trim())}/messages${qs ? `?${qs}` : ""}`;
  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${config.bearerKey.trim()}`,
        },
      },
      opts,
    );
    if (res.status === 401 || res.status === 403) {
      return { ok: false, code: "unauthorized", statusCode: res.status, messages: [], nextCursor: null, detail: `HTTP ${res.status}` };
    }
    if (res.status === 404) {
      return { ok: false, code: "not-found", statusCode: res.status, messages: [], nextCursor: null, detail: "HTTP 404" };
    }
    if (!res.ok) {
      return { ok: false, code: "relay-error", statusCode: res.status, messages: [], nextCursor: null, detail: `HTTP ${res.status}` };
    }
    const body = (await res.json().catch(() => null)) as {
      ok?: boolean;
      messages?: RelayWireIndex[];
      next_cursor?: string | null;
      nextCursor?: string | null;
    } | null;
    if (!body || body.ok !== true || !Array.isArray(body.messages)) {
      return { ok: false, code: "relay-error", statusCode: res.status, messages: [], nextCursor: null, detail: "Malformed message list payload" };
    }
    return {
      ok: true,
      statusCode: res.status,
      messages: body.messages,
      nextCursor: body.next_cursor ?? body.nextCursor ?? null,
      detail: `HTTP ${res.status} (${body.messages.length})`,
    };
  } catch {
    return { ok: false, code: "offline", statusCode: null, messages: [], nextCursor: null, detail: "offline" };
  }
}

export async function fetchSealedMessage(
  config: RelayAuthConfig,
  messageId: string,
  opts?: RelayRequestOptions,
): Promise<RelayFetchMessageResult> {
  const valid = validateRelayBaseUrl(config.baseUrl, opts);
  if (!valid.ok || !valid.url) {
    return { ok: false, code: "invalid-url", statusCode: null, detail: valid.reason ?? "Invalid URL" };
  }
  if (!config.inboxId.trim() || !config.bearerKey.trim()) {
    return { ok: false, code: "missing-credentials", statusCode: null, detail: "inboxId and bearerKey are required" };
  }
  if (!messageId.trim()) {
    return { ok: false, code: "invalid-payload", statusCode: null, detail: "messageId is required" };
  }
  const url = `${valid.url}/v1/inboxes/${encodeURIComponent(config.inboxId.trim())}/messages/${encodeURIComponent(messageId.trim())}`;
  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${config.bearerKey.trim()}`,
        },
      },
      opts,
    );
    if (res.status === 401 || res.status === 403) {
      return { ok: false, code: "unauthorized", statusCode: res.status, detail: `HTTP ${res.status}` };
    }
    if (res.status === 404) {
      return { ok: false, code: "not-found", statusCode: res.status, detail: "HTTP 404" };
    }
    if (!res.ok) {
      return { ok: false, code: "relay-error", statusCode: res.status, detail: `HTTP ${res.status}` };
    }
    const body = (await res.json().catch(() => null)) as Partial<RelaySealedMessageWire> | null;
    if (
      !body ||
      body.ok !== true ||
      !body.index ||
      !body.envelope ||
      !Array.isArray(body.raw) ||
      !Array.isArray(body.parsed)
    ) {
      return { ok: false, code: "invalid-payload", statusCode: res.status, detail: "Malformed sealed message payload" };
    }
    return { ok: true, statusCode: res.status, payload: body as RelaySealedMessageWire, detail: `HTTP ${res.status}` };
  } catch {
    return { ok: false, code: "offline", statusCode: null, detail: "offline" };
  }
}

function normalizeSubjectForThread(subject: string): string {
  return subject
    .replace(/^(?:\s*(?:re|fwd?|返信|転送)\s*[:：]\s*)+/i, "")
    .trim()
    .toLowerCase();
}

export function deriveThreadId(record: Pick<DecryptedMailRecord, "id" | "headers" | "messageId" | "subject">): string {
  const refs = record.headers.references?.trim();
  if (refs) {
    const first = refs.split(/\s+/)[0];
    if (first) return `thr:${first}`;
  }
  const inReplyTo = record.headers["in-reply-to"]?.trim();
  if (inReplyTo) return `thr:${inReplyTo}`;
  if (record.messageId?.trim()) return `thr:${record.messageId.trim()}`;
  if (record.subject.trim()) {
    const norm = normalizeSubjectForThread(record.subject);
    if (norm) return `thr-subj:${norm}`;
  }
  return `thr:${record.id}`;
}

export function assembleClientThreads(messages: readonly DecryptedMailView[]): ClientMailThread[] {
  const grouped = new Map<string, DecryptedMailView[]>();
  for (const msg of messages) {
    const bucket = grouped.get(msg.threadId) ?? [];
    bucket.push(msg);
    grouped.set(msg.threadId, bucket);
  }
  const threads: ClientMailThread[] = [];
  for (const [threadId, group] of grouped.entries()) {
    group.sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));
    const latest = group[group.length - 1]!;
    const categories = new Set<string>();
    for (const m of group) {
      for (const c of m.triage.categories) categories.add(c);
    }
    threads.push({
      threadId,
      subject: group[0]!.subject || "(件名なし)",
      messageIds: group.map((m) => m.id),
      messageCount: group.length,
      lastActivityAt: latest.receivedAt,
      hasUnread: group.some((m) => !m.isRead),
      isDemo: group.every((m) => m.isDemo),
      categories: [...categories],
    });
  }
  return threads.sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
}

export function toJmapEmail(msg: DecryptedMailView): JmapEmailProjection {
  return {
    id: msg.id,
    blobId: msg.cid,
    threadId: msg.threadId,
    mailboxIds: { inbox: true },
    keywords: msg.isRead ? { $seen: true } : {},
    from: msg.from ? [msg.from] : [],
    to: [...msg.to],
    cc: [...msg.cc],
    subject: msg.subject,
    receivedAt: msg.receivedAt,
    size: msg.rawPlaintextBytes,
  };
}

export async function syncRelayInbox(
  config: RelayAuthConfig,
  keystore: ClientKeystore,
  cursor?: RelaySyncCursor | null,
  opts?: RelayRequestOptions & { limit?: number; trustedRelayDids?: ReadonlySet<string> },
): Promise<RelaySyncResult> {
  const syncedAt = new Date().toISOString();
  const baseCursor: RelaySyncCursor = cursor ?? { nextCursor: null, seenIds: [], lastSyncedAt: null };
  const listed = await listInboxMessages(config, baseCursor, opts);
  if (!listed.ok) {
    return {
      ok: false,
      code: listed.code,
      syncedAt,
      cursor: baseCursor,
      indexCount: 0,
      messages: [],
      threads: [],
      failures: [],
      detail: listed.detail,
    };
  }
  if (keystore.status !== "unlocked") {
    return {
      ok: false,
      code: "keystore-locked",
      syncedAt,
      cursor: baseCursor,
      indexCount: listed.messages.length,
      messages: [],
      threads: [],
      failures: [],
      detail: `${listed.messages.length} 件の暗号化索引を確認しましたが、鍵がロック中のため復号していません。`,
    };
  }

  const seenSet = new Set(baseCursor.seenIds);
  const decryptedViews: DecryptedMailView[] = [];
  const failures: Array<{ messageId: string; reason: string }> = [];

  for (const idx of listed.messages) {
    if (seenSet.has(idx.id)) continue;
    const fetched = await fetchSealedMessage(config, idx.id, opts);
    if (!fetched.ok || !fetched.payload) {
      failures.push({ messageId: idx.id, reason: fetched.detail });
      continue;
    }
    try {
      const record = await decryptSealedMailBundle(
        {
          envelope: fetched.payload.envelope,
          raw: fetched.payload.raw,
          parsed: fetched.payload.parsed,
          index: fetched.payload.index,
        },
        keystore,
        { trustedRelayDids: opts?.trustedRelayDids },
      );
      const threadId = deriveThreadId(record);
      const triage = classifyMailTriage({
        id: record.id,
        threadId,
        from: record.from,
        subject: record.subject,
        text: record.text,
        receivedAt: record.receivedAt,
        isRead: false,
        attachments: record.attachments,
      });
      decryptedViews.push({
        ...record,
        threadId,
        isRead: false,
        isDemo: false,
        triage,
      });
      seenSet.add(idx.id);
    } catch (err) {
      failures.push({
        messageId: idx.id,
        reason: err instanceof Error ? err.message : "decrypt-failed",
      });
    }
  }

  const threads = assembleClientThreads(decryptedViews);
  return {
    ok: true,
    syncedAt,
    cursor: {
      nextCursor: listed.nextCursor,
      seenIds: [...seenSet],
      lastSyncedAt: syncedAt,
    },
    indexCount: listed.messages.length,
    messages: decryptedViews,
    threads,
    failures,
    detail: `同期完了: 復号 ${decryptedViews.length} 件 / 失敗 ${failures.length} 件`,
  };
}
