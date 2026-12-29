/**
 * Default-OFF, strictly opt-in Affect Signal advisory contract for Otegami.
 *
 * Aligned with cloud-itonami/itonami ADR-0037 (AWAI-4618 / AWAI-4619, parent AWAI-4617):
 * - Default enabled: false (explicit opt-in + complete KOTOBA-164 consent required).
 * - EU AI Act Art. 5(1)(f) prohibited contexts fail closed.
 * - License fail-closed allowlist: commercial-safe non-Hume models only
 *   (zero Hume SaaS calls, zero GFTD lg_hume, zero Hermes dependency).
 * - ADR-0093 digest-only output: raw subject/body/html/addresses/headers NEVER
 *   appear in Handan advisories or logs; only safe refId + SHA-256 contentDigest.
 * - Strictly proposal-only and non-blocking: proposalOnly=true,
 *   authorityMutated=false, sendBlocked=false.
 * - Optional loopback-only Murakumo caller interface (disabled unless opted in
 *   and caller passes an enabled loopback adapter; offline/error returns unavailable).
 */

import { sha256Hex } from "./crypto.ts";

export const AFFECT_ADVISORY_SCHEMA = "awai.otegami.affect-advisory.v1" as const;
export const AFFECT_ADVISORY_SCOPE = "codex:AWAI-4619-otegami" as const;
export const AFFECT_ADVISORY_LINEAR = "AWAI-4619" as const;
export const AFFECT_ADVISORY_PARENT_LINEAR = "AWAI-4617" as const;
export const AFFECT_ADVISORY_ADR = "ADR-0037" as const;
export const AFFECT_TAXONOMY_REFERENCE =
  "Cowen & Keltner / GoEmotions (Apache-2.0) / Hume docs reference only" as const;
export const DEFAULT_LOOPBACK_MURAKUMO_URL = "http://127.0.0.1:18080/v1/chat/completions" as const;
export const MAX_LIVE_AGE_MS = 30 * 60 * 1000;
const DEFAULT_ADAPTER_TIMEOUT_MS = 4000;

export const AFFECT_PROHIBITED_CONTEXTS = [
  "workplace-monitoring",
  "education-monitoring",
  "forensic-lie-detection",
  "credit-or-reward-scoring",
] as const;

export const AFFECT_ALLOWED_CONTEXTS = [
  "self-communication-aid",
  "public-media-analysis",
  "authoring-expression-check",
  "consented-inbox-triage-aid",
] as const;

export type AffectProhibitedContext = (typeof AFFECT_PROHIBITED_CONTEXTS)[number];
export type AffectAllowedContext = (typeof AFFECT_ALLOWED_CONTEXTS)[number];
export type AffectContext = AffectAllowedContext | AffectProhibitedContext;

export const AFFECT_ALLOWED_MODEL_IDS = [
  "murakumo:qwen4-35b-a3b",
  "qwen:qwen2.5-omni-7b",
  "openbmb:minicpm-o-2.6",
  "openbmb:minicpm-o-4.5",
  "samlowe:roberta-base-go_emotions",
] as const;

export const AFFECT_BLOCKED_MODEL_IDS = [
  "hume:expression-measurement-api",
  "gftd:lg-hume-oka-student",
  "ids-cv:wrime",
  "qwen:qwen2.5-omni-3b",
  "audeering:opensmile-egemaps",
  "audeering:wav2vec2-msp-dim",
  "usc:libreface",
  "py-feat:detector-v2",
  "funaudio:emotion2vec-plus",
  "humanmllm:r1-omni",
  "affectgpt:qwen2.5-7b",
] as const;

export type AffectFailCode =
  | "OPT_IN_DISABLED"
  | "CONTEXT_PROHIBITED"
  | "UNKNOWN_CONTEXT"
  | "CONSENT_REQUIRED"
  | "LICENSE_GATE_FAILED"
  | "UNKNOWN_MODEL"
  | "SECRET_OR_PII_FORBIDDEN"
  | "RAW_CONTENT_FORBIDDEN"
  | "OBSERVED_HYPOTHESIS_CONFLATION"
  | "FORENSIC_TRUTH_CLAIM_FORBIDDEN"
  | "INVALID_BOUNDS"
  | "STALE_OR_FUTURE_TIMESTAMP"
  | "EGRESS_BLOCKED"
  | "ADAPTER_DISABLED"
  | "ADAPTER_UNAVAILABLE";

export interface AffectConsentScope {
  readonly reversible: boolean;
  readonly externalTransmission: boolean;
  readonly piiIncluded: boolean;
  readonly impactScope: string;
}

export interface AffectAdvisoryOptInConfig {
  readonly enabled: boolean;
  readonly context?: AffectContext | string;
  readonly consent?: AffectConsentScope | null;
  readonly modelId?: string;
  readonly handanScope?: string;
}

export const DEFAULT_AFFECT_ADVISORY_CONFIG: AffectAdvisoryOptInConfig = Object.freeze({
  enabled: false,
  context: "consented-inbox-triage-aid",
  consent: null,
  modelId: "murakumo:qwen4-35b-a3b",
  handanScope: AFFECT_ADVISORY_SCOPE,
});

export interface AffectModelProfile {
  readonly modelId: string;
  readonly displayName: string;
  readonly modality: "text" | "multimodal" | "audio" | "image";
  readonly license: string;
  readonly commercialAllowed: boolean;
  readonly licenseGatePassed: boolean;
  readonly egressRequired: boolean;
  readonly notes: string;
}

export const AFFECT_MODEL_REGISTRY: readonly AffectModelProfile[] = Object.freeze([
  // Allowlisted commercial-safe non-Hume models
  {
    modelId: "murakumo:qwen4-35b-a3b",
    displayName: "Murakumo Qwen4 35B A3B",
    modality: "text",
    license: "local-fleet (owned inference, no external API)",
    commercialAllowed: true,
    licenseGatePassed: true,
    egressRequired: false,
    notes: "Loopback/local owned fleet text affect hypothesis, zero external API cost.",
  },
  {
    modelId: "qwen:qwen2.5-omni-7b",
    displayName: "Qwen2.5-Omni 7B",
    modality: "multimodal",
    license: "Apache-2.0",
    commercialAllowed: true,
    licenseGatePassed: true,
    egressRequired: false,
    notes: "Apache-2.0 commercial-safe 7B multimodal adapter slot.",
  },
  {
    modelId: "openbmb:minicpm-o-2.6",
    displayName: "MiniCPM-o 2.6",
    modality: "multimodal",
    license: "Apache-2.0",
    commercialAllowed: true,
    licenseGatePassed: true,
    egressRequired: false,
    notes: "Apache-2.0 commercial-safe omni multimodal adapter slot.",
  },
  {
    modelId: "openbmb:minicpm-o-4.5",
    displayName: "MiniCPM-o 4.5",
    modality: "multimodal",
    license: "Apache-2.0",
    commercialAllowed: true,
    licenseGatePassed: true,
    egressRequired: false,
    notes: "Apache-2.0 commercial-safe omni multimodal adapter slot.",
  },
  {
    modelId: "samlowe:roberta-base-go_emotions",
    displayName: "RoBERTa base GoEmotions",
    modality: "text",
    license: "MIT",
    commercialAllowed: true,
    licenseGatePassed: true,
    egressRequired: false,
    notes: "MIT English multi-label text affect hypothesis; base/data provenance retained.",
  },
  // Blocked fail-closed models
  {
    modelId: "hume:expression-measurement-api",
    displayName: "Hume Expression Measurement API",
    modality: "multimodal",
    license: "proprietary SaaS (owner directive excluded)",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: true,
    notes: "Reference taxonomy only. Zero Hume SaaS API calls.",
  },
  {
    modelId: "gftd:lg-hume-oka-student",
    displayName: "GFTD lg_hume Oka student",
    modality: "audio",
    license: "GFTD boundary + Hume sunset 2026-06-14",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: true,
    notes: "Excluded by GFTD boundary and Hume model sunset.",
  },
  {
    modelId: "ids-cv:wrime",
    displayName: "WRIME",
    modality: "image",
    license: "CC BY-NC-ND 4.0",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: false,
    notes: "Non-commercial, no derivatives. Research only.",
  },
  {
    modelId: "qwen:qwen2.5-omni-3b",
    displayName: "Qwen2.5-Omni 3B",
    modality: "multimodal",
    license: "Qwen Research License (non-commercial 3B)",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: false,
    notes: "Blocked fail-closed: 3B variant is not cleared for commercial use.",
  },
  {
    modelId: "audeering:opensmile-egemaps",
    displayName: "openSMILE eGeMAPS",
    modality: "audio",
    license: "audEERING proprietary NC license",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: false,
    notes: "Proprietary non-commercial license. Research only.",
  },
  {
    modelId: "audeering:wav2vec2-msp-dim",
    displayName: "wav2vec2 MSP-DIM",
    modality: "audio",
    license: "CC BY-NC-SA 4.0",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: false,
    notes: "Non-commercial share-alike. Research only.",
  },
  {
    modelId: "usc:libreface",
    displayName: "LibreFace",
    modality: "image",
    license: "USC Research License",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: false,
    notes: "Research license. Research only.",
  },
  {
    modelId: "py-feat:detector-v2",
    displayName: "Py-Feat detector v2",
    modality: "image",
    license: "CC BY-NC 4.0 (pretrained weights)",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: false,
    notes: "Non-commercial pretrained weights. Research only.",
  },
  {
    modelId: "funaudio:emotion2vec-plus",
    displayName: "emotion2vec+",
    modality: "audio",
    license: "FunASR custom model license",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: false,
    notes: "Requires explicit commercial clearance before any commercial use.",
  },
  {
    modelId: "humanmllm:r1-omni",
    displayName: "R1-Omni",
    modality: "multimodal",
    license: "research / unverified commercial clearance",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: false,
    notes: "Blocked fail-closed: unverified commercial license / non-commercial weights.",
  },
  {
    modelId: "affectgpt:qwen2.5-7b",
    displayName: "AffectGPT Qwen2.5-7B",
    modality: "multimodal",
    license: "research / non-commercial weights",
    commercialAllowed: false,
    licenseGatePassed: false,
    egressRequired: false,
    notes: "Blocked fail-closed: non-commercial research dataset/weight provenance.",
  },
]);

const MODEL_BY_ID = new Map<string, AffectModelProfile>(
  AFFECT_MODEL_REGISTRY.map((profile) => [profile.modelId, profile]),
);

const SAFE_REF_ID_RE = /^[A-Za-z0-9._:-]{1,128}$/;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const SECRET_SUBSTRINGS = [
  "re_",
  "whsec_",
  "ya29.",
  "sk-",
  "ghp_",
  "rk_",
  "-----BEGIN",
  "MC4CAQAwBQYDK2VwBCIE",
] as const;

const FORBIDDEN_RAW_CONTENT_KEYS = [
  "subject",
  "text",
  "html",
  "body",
  "rawBody",
  "rawText",
  "from",
  "to",
  "cc",
  "headers",
  "transcript",
  "messageBody",
] as const;

const FORBIDDEN_RAW_CONTENT_KEY_SET = new Set<string>(FORBIDDEN_RAW_CONTENT_KEYS);

const ELEVATED_URGENCY_THRESHOLD = 0.7;
const TENSION_AROUSAL_THRESHOLD = 0.65;
const TENSION_VALENCE_THRESHOLD = 0.4;

export interface AffectLicenseCheck {
  readonly modelId: string;
  readonly known: boolean;
  readonly licenseGatePassed: boolean;
  readonly commercialAllowed: boolean;
  readonly blocked: boolean;
  readonly code?: "LICENSE_GATE_FAILED" | "UNKNOWN_MODEL";
  readonly reason: string;
}

export function checkAffectModelLicense(modelId: string): AffectLicenseCheck {
  const profile = MODEL_BY_ID.get(modelId);
  if (!profile) {
    return {
      modelId,
      known: false,
      licenseGatePassed: false,
      commercialAllowed: false,
      blocked: true,
      code: "UNKNOWN_MODEL",
      reason: "Unknown affect model fails closed.",
    };
  }
  if (!profile.licenseGatePassed || !profile.commercialAllowed) {
    return {
      modelId,
      known: true,
      licenseGatePassed: false,
      commercialAllowed: false,
      blocked: true,
      code: "LICENSE_GATE_FAILED",
      reason: `Blocked by license gate: ${profile.license}`,
    };
  }
  return {
    modelId,
    known: true,
    licenseGatePassed: true,
    commercialAllowed: true,
    blocked: false,
    reason: "Commercial-safe non-Hume model on allowlist.",
  };
}

export interface AffectContextCheck {
  readonly allowed: boolean;
  readonly context: string;
  readonly prohibited: boolean;
  readonly code?: "CONTEXT_PROHIBITED" | "UNKNOWN_CONTEXT" | "CONSENT_REQUIRED";
  readonly reason: string;
}

export function checkAffectContextAllowed(
  context: string,
  consent?: AffectConsentScope | null,
): AffectContextCheck {
  if ((AFFECT_PROHIBITED_CONTEXTS as readonly string[]).includes(context)) {
    return {
      allowed: false,
      context,
      prohibited: true,
      code: "CONTEXT_PROHIBITED",
      reason:
        "Prohibited under EU AI Act Art. 5(1)(f) (emotion inference in workplace, education, forensic, or scoring contexts) and ADR-0022.",
    };
  }
  if (!(AFFECT_ALLOWED_CONTEXTS as readonly string[]).includes(context)) {
    return {
      allowed: false,
      context,
      prohibited: false,
      code: "UNKNOWN_CONTEXT",
      reason: "Unknown affect context fails closed.",
    };
  }
  if (
    !consent ||
    consent.reversible !== true ||
    consent.externalTransmission !== false ||
    consent.piiIncluded !== false ||
    typeof consent.impactScope !== "string" ||
    consent.impactScope.trim() === ""
  ) {
    return {
      allowed: false,
      context,
      prohibited: false,
      code: "CONSENT_REQUIRED",
      reason:
        "Complete KOTOBA-164 consent scope is required (reversible=true, externalTransmission=false, piiIncluded=false, non-empty impactScope).",
    };
  }
  return {
    allowed: true,
    context,
    prohibited: false,
    reason: "Consented transparent context with complete KOTOBA-164 consent scope.",
  };
}

export interface LoopbackUrlValidation {
  readonly ok: boolean;
  readonly url?: string;
  readonly reason?: string;
}

export function validateLoopbackMurakumoUrl(rawUrl: string): LoopbackUrlValidation {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) return { ok: false, reason: "Loopback endpoint URL is empty." };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "Loopback endpoint URL is malformed." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: "Only http: or https: loopback endpoints are permitted." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Credentials must not be embedded in endpoint URL." };
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "gftd.jp" || host.endsWith(".gftd.jp") || host.includes(".gftd.")) {
    return { ok: false, reason: "GFTD hosts are forbidden." };
  }
  if (host === "hume.ai" || host.endsWith(".hume.ai")) {
    return { ok: false, reason: "Hume SaaS endpoints are forbidden." };
  }
  const isLoopback = host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "[::1]";
  if (!isLoopback) {
    return { ok: false, reason: "Only loopback Murakumo endpoints are allowed (egress off)." };
  }
  if (parsed.port === "8788") {
    return { ok: false, reason: "Port 8788 is reserved for Yataverse OSDK server." };
  }
  return { ok: true, url: parsed.toString() };
}

export interface AffectSignalScores {
  readonly valence: number;
  readonly arousal: number;
  readonly dominance: number;
  readonly urgency: number;
  readonly confidence: number;
}

export interface AffectSignalInput extends AffectSignalScores {
  readonly epistemicStatus?: string;
  readonly forensicTruth?: boolean;
  readonly observedAt?: string;
}

export interface LoopbackMurakumoAffectRequest {
  readonly refId: string;
  readonly contentDigest: string;
  readonly modelId: string;
  readonly context: AffectAllowedContext;
  readonly textForLocalInference: string;
}

export interface LoopbackMurakumoAffectAdapter {
  readonly enabled: boolean;
  readonly endpointUrl: string;
  readonly infer: (req: LoopbackMurakumoAffectRequest) => Promise<AffectSignalScores | null>;
}

export interface CreateLoopbackMurakumoAdapterOptions {
  readonly enabled?: boolean;
  readonly endpointUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

function isUnitInterval(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

function parseSignalScores(candidate: unknown): AffectSignalScores | null {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return null;
  const row = candidate as Record<string, unknown>;
  if (
    !isUnitInterval(row.valence) ||
    !isUnitInterval(row.arousal) ||
    !isUnitInterval(row.dominance) ||
    !isUnitInterval(row.urgency) ||
    !isUnitInterval(row.confidence)
  ) {
    return null;
  }
  return {
    valence: row.valence,
    arousal: row.arousal,
    dominance: row.dominance,
    urgency: row.urgency,
    confidence: row.confidence,
  };
}

function extractJsonObjectFromText(raw: string): unknown {
  const trimmed = raw.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(trimmed.slice(start, end + 1)) as unknown;
  } catch {
    return null;
  }
}

export function createLoopbackMurakumoAdapter(
  opts: CreateLoopbackMurakumoAdapterOptions = {},
): LoopbackMurakumoAffectAdapter {
  const enabled = opts.enabled === true;
  const endpointUrl = opts.endpointUrl ?? DEFAULT_LOOPBACK_MURAKUMO_URL;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_ADAPTER_TIMEOUT_MS;

  return {
    enabled,
    endpointUrl,
    async infer(req: LoopbackMurakumoAffectRequest): Promise<AffectSignalScores | null> {
      if (!enabled) return null;
      const valid = validateLoopbackMurakumoUrl(endpointUrl);
      if (!valid.ok || !valid.url) return null;
      const fetchFn = opts.fetchImpl ?? globalThis.fetch;
      if (typeof fetchFn !== "function") return null;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetchFn(valid.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            model: req.modelId,
            temperature: 0,
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content:
                  "Return JSON with numeric [0,1] keys valence, arousal, dominance, urgency, confidence only. Behavioral proxy hypothesis, never forensic truth.",
              },
              {
                role: "user",
                content: req.textForLocalInference,
              },
            ],
          }),
          signal: controller.signal,
        });
        if (!res.ok) return null;
        const payload = (await res.json().catch(() => null)) as {
          choices?: Array<{ message?: { content?: unknown } }>;
        } | null;
        const content = payload?.choices?.[0]?.message?.content;
        if (typeof content !== "string") return null;
        return parseSignalScores(extractJsonObjectFromText(content));
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export interface MailAffectContentInput {
  readonly refId: string;
  readonly subject?: string;
  readonly text?: string;
  readonly html?: string | null;
  readonly from?: string;
  readonly to?: readonly string[];
  readonly cc?: readonly string[];
  readonly headers?: Readonly<Record<string, string>>;
}

export interface MailAffectHandanAdvisory {
  readonly schema: typeof AFFECT_ADVISORY_SCHEMA;
  readonly adr: typeof AFFECT_ADVISORY_ADR;
  readonly linearRef: typeof AFFECT_ADVISORY_LINEAR;
  readonly parentLinearRef: typeof AFFECT_ADVISORY_PARENT_LINEAR;
  readonly forHandanScope: string;
  readonly status: "available" | "unavailable";
  readonly epistemicStatus: "hypothesis";
  readonly enabled: boolean;
  readonly refId: string;
  readonly contentDigest: string;
  readonly modelId: string | null;
  readonly context: string | null;
  readonly licenseGatePassed: boolean;
  readonly proposalOnly: true;
  readonly authorityMutated: false;
  readonly requiresOwnerMutated: false;
  readonly holdMutated: false;
  readonly rewardMutated: false;
  readonly consentMutated: false;
  readonly sendBlocked: false;
  readonly piiExcluded: true;
  readonly egressOff: true;
  readonly r2Used: false;
  readonly forensicTruthClaimForbidden: true;
  readonly requiresHumanInterpretation: true;
  readonly taxonomyReference: typeof AFFECT_TAXONOMY_REFERENCE;
  readonly elevatedUrgencyHint: boolean;
  readonly tensionOrDistressHint: boolean;
  readonly recommendCarefulReviewOrTone: boolean;
  readonly signalSummary: AffectSignalScores | null;
  readonly failCode: AffectFailCode | null;
  readonly reasons: readonly string[];
}

export interface EvaluateMailAffectOptions {
  readonly signal?: AffectSignalInput | null;
  readonly adapter?: LoopbackMurakumoAffectAdapter | null;
  readonly live?: boolean;
  readonly now?: number;
  readonly maxAgeMs?: number;
}

function containsSecretPattern(text: string): boolean {
  return SECRET_SUBSTRINGS.some((pattern) => text.includes(pattern));
}

function isSafeStringValue(value: string): boolean {
  return !containsSecretPattern(value) && !EMAIL_RE.test(value);
}

function isSafeRefId(refId: unknown): refId is string {
  return (
    typeof refId === "string" &&
    SAFE_REF_ID_RE.test(refId) &&
    !containsSecretPattern(refId) &&
    !EMAIL_RE.test(refId)
  );
}

function hasForbiddenRawKeyDeep(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some((item) => hasForbiddenRawKeyDeep(item));
  const row = value as Record<string, unknown>;
  for (const key of Object.keys(row)) {
    if (FORBIDDEN_RAW_CONTENT_KEY_SET.has(key)) return true;
    if (hasForbiddenRawKeyDeep(row[key])) return true;
  }
  return false;
}

export function assertAdvisoryDigestOnlyAndSecretFree(value: unknown): boolean {
  if (hasForbiddenRawKeyDeep(value)) return false;
  let serialized: string;
  try {
    serialized = JSON.stringify(value) ?? "";
  } catch {
    return false;
  }
  if (!serialized) return false;
  if (containsSecretPattern(serialized)) return false;
  if (EMAIL_RE.test(serialized)) return false;
  return true;
}

function canonicalizeMailInput(mail: MailAffectContentInput): string {
  const sortedHeaders: Record<string, string> = {};
  if (mail.headers) {
    for (const key of Object.keys(mail.headers).sort()) {
      sortedHeaders[key.toLowerCase()] = String(mail.headers[key] ?? "");
    }
  }
  return JSON.stringify({
    refId: mail.refId ?? "",
    subject: mail.subject ?? "",
    text: mail.text ?? "",
    html: mail.html ?? null,
    from: mail.from ?? "",
    to: [...(mail.to ?? [])],
    cc: [...(mail.cc ?? [])],
    headers: sortedHeaders,
  });
}

export async function computeMailAffectContentDigest(
  mail: MailAffectContentInput,
): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalizeMailInput(mail));
  return `sha256:${await sha256Hex(bytes)}`;
}

function sanitizeOptionalLabel(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return isSafeStringValue(value) ? value : null;
}

function buildUnavailableAdvisory(params: {
  readonly forHandanScope: string;
  readonly enabled: boolean;
  readonly refId: string;
  readonly contentDigest: string;
  readonly modelId: string | null;
  readonly context: string | null;
  readonly licenseGatePassed: boolean;
  readonly failCode: AffectFailCode;
  readonly reasons: readonly string[];
}): MailAffectHandanAdvisory {
  return {
    schema: AFFECT_ADVISORY_SCHEMA,
    adr: AFFECT_ADVISORY_ADR,
    linearRef: AFFECT_ADVISORY_LINEAR,
    parentLinearRef: AFFECT_ADVISORY_PARENT_LINEAR,
    forHandanScope: params.forHandanScope,
    status: "unavailable",
    epistemicStatus: "hypothesis",
    enabled: params.enabled,
    refId: params.refId,
    contentDigest: params.contentDigest,
    modelId: params.modelId,
    context: params.context,
    licenseGatePassed: params.licenseGatePassed,
    proposalOnly: true,
    authorityMutated: false,
    requiresOwnerMutated: false,
    holdMutated: false,
    rewardMutated: false,
    consentMutated: false,
    sendBlocked: false,
    piiExcluded: true,
    egressOff: true,
    r2Used: false,
    forensicTruthClaimForbidden: true,
    requiresHumanInterpretation: true,
    taxonomyReference: AFFECT_TAXONOMY_REFERENCE,
    elevatedUrgencyHint: false,
    tensionOrDistressHint: false,
    recommendCarefulReviewOrTone: false,
    signalSummary: null,
    failCode: params.failCode,
    reasons: params.reasons,
  };
}

export async function evaluateMailAffectAdvisory(
  mail: MailAffectContentInput,
  config?: AffectAdvisoryOptInConfig | null,
  options?: EvaluateMailAffectOptions,
): Promise<MailAffectHandanAdvisory> {
  const effectiveConfig = config ?? DEFAULT_AFFECT_ADVISORY_CONFIG;
  const contentDigest = await computeMailAffectContentDigest(mail);
  const handanScope = sanitizeOptionalLabel(effectiveConfig.handanScope) ?? AFFECT_ADVISORY_SCOPE;
  const safeModelId = sanitizeOptionalLabel(effectiveConfig.modelId);
  const safeContext = sanitizeOptionalLabel(effectiveConfig.context);

  // Gate 1: refId safety check (ADR-0093)
  if (!isSafeRefId(mail.refId)) {
    return buildUnavailableAdvisory({
      forHandanScope: handanScope,
      enabled: effectiveConfig.enabled === true,
      refId: "redacted",
      contentDigest,
      modelId: safeModelId,
      context: safeContext,
      licenseGatePassed: false,
      failCode: "SECRET_OR_PII_FORBIDDEN",
      reasons: ["refId contains invalid characters, email address, or secret pattern"],
    });
  }
  const refId = mail.refId;

  // Gate 2: Default-OFF opt-in
  if (effectiveConfig.enabled !== true) {
    return buildUnavailableAdvisory({
      forHandanScope: handanScope,
      enabled: false,
      refId,
      contentDigest,
      modelId: safeModelId,
      context: safeContext,
      licenseGatePassed: false,
      failCode: "OPT_IN_DISABLED",
      reasons: ["affect advisory is default-OFF until explicit user opt-in"],
    });
  }

  // Reject PII/secret patterns embedded in config labels
  if (
    (typeof effectiveConfig.context === "string" && safeContext === null) ||
    (typeof effectiveConfig.modelId === "string" && safeModelId === null)
  ) {
    return buildUnavailableAdvisory({
      forHandanScope: handanScope,
      enabled: true,
      refId,
      contentDigest,
      modelId: safeModelId,
      context: safeContext,
      licenseGatePassed: false,
      failCode: "SECRET_OR_PII_FORBIDDEN",
      reasons: ["config metadata contains email address or secret pattern"],
    });
  }

  // Gate 3: EU AI Act Art. 5(1)(f) context + KOTOBA-164 consent scope
  const contextValue = safeContext ?? "";
  const contextCheck = checkAffectContextAllowed(contextValue, effectiveConfig.consent ?? null);
  if (!contextCheck.allowed) {
    return buildUnavailableAdvisory({
      forHandanScope: handanScope,
      enabled: true,
      refId,
      contentDigest,
      modelId: safeModelId,
      context: safeContext,
      licenseGatePassed: false,
      failCode: contextCheck.code ?? "CONSENT_REQUIRED",
      reasons: [contextCheck.reason],
    });
  }

  // Gate 4: License fail-closed model allowlist (commercial-safe non-Hume only)
  const modelIdValue = safeModelId ?? "";
  const licenseCheck = checkAffectModelLicense(modelIdValue);
  if (!licenseCheck.licenseGatePassed || !licenseCheck.commercialAllowed) {
    return buildUnavailableAdvisory({
      forHandanScope: handanScope,
      enabled: true,
      refId,
      contentDigest,
      modelId: safeModelId,
      context: safeContext,
      licenseGatePassed: false,
      failCode: licenseCheck.code ?? "LICENSE_GATE_FAILED",
      reasons: [licenseCheck.reason],
    });
  }

  // Gate 5: Obtain hypothesis scores from explicit signal input or enabled loopback adapter
  let rawScores: AffectSignalScores | null = null;
  if (options?.signal !== undefined && options.signal !== null) {
    const signalInput = options.signal;
    if (hasForbiddenRawKeyDeep(signalInput)) {
      return buildUnavailableAdvisory({
        forHandanScope: handanScope,
        enabled: true,
        refId,
        contentDigest,
        modelId: modelIdValue,
        context: contextValue,
        licenseGatePassed: true,
        failCode: "RAW_CONTENT_FORBIDDEN",
        reasons: ["signal input must not carry raw message content or header fields"],
      });
    }
    if (signalInput.forensicTruth === true) {
      return buildUnavailableAdvisory({
        forHandanScope: handanScope,
        enabled: true,
        refId,
        contentDigest,
        modelId: modelIdValue,
        context: contextValue,
        licenseGatePassed: true,
        failCode: "FORENSIC_TRUTH_CLAIM_FORBIDDEN",
        reasons: ["affect signals are behavioral proxy hypotheses, never forensic truth"],
      });
    }
    if (signalInput.epistemicStatus !== undefined && signalInput.epistemicStatus !== "hypothesis") {
      return buildUnavailableAdvisory({
        forHandanScope: handanScope,
        enabled: true,
        refId,
        contentDigest,
        modelId: modelIdValue,
        context: contextValue,
        licenseGatePassed: true,
        failCode: "OBSERVED_HYPOTHESIS_CONFLATION",
        reasons: ["AffectSignal must carry epistemicStatus='hypothesis'"],
      });
    }
    if (options.live === true) {
      if (typeof signalInput.observedAt !== "string") {
        return buildUnavailableAdvisory({
          forHandanScope: handanScope,
          enabled: true,
          refId,
          contentDigest,
          modelId: modelIdValue,
          context: contextValue,
          licenseGatePassed: true,
          failCode: "STALE_OR_FUTURE_TIMESTAMP",
          reasons: ["live evaluation requires a fresh observedAt ISO timestamp"],
        });
      }
      const parsedTime = Date.parse(signalInput.observedAt);
      const now = options.now ?? Date.now();
      const maxAgeMs = options.maxAgeMs ?? MAX_LIVE_AGE_MS;
      if (Number.isNaN(parsedTime) || now - parsedTime > maxAgeMs || parsedTime > now) {
        return buildUnavailableAdvisory({
          forHandanScope: handanScope,
          enabled: true,
          refId,
          contentDigest,
          modelId: modelIdValue,
          context: contextValue,
          licenseGatePassed: true,
          failCode: "STALE_OR_FUTURE_TIMESTAMP",
          reasons: ["observedAt is stale (>30m) or in the future"],
        });
      }
    }
    rawScores = parseSignalScores(signalInput);
    if (!rawScores) {
      return buildUnavailableAdvisory({
        forHandanScope: handanScope,
        enabled: true,
        refId,
        contentDigest,
        modelId: modelIdValue,
        context: contextValue,
        licenseGatePassed: true,
        failCode: "INVALID_BOUNDS",
        reasons: ["signal scores must be finite numbers in [0, 1]"],
      });
    }
  } else if (options?.adapter) {
    if (options.adapter.enabled !== true) {
      return buildUnavailableAdvisory({
        forHandanScope: handanScope,
        enabled: true,
        refId,
        contentDigest,
        modelId: modelIdValue,
        context: contextValue,
        licenseGatePassed: true,
        failCode: "ADAPTER_DISABLED",
        reasons: ["loopback Murakumo adapter is disabled"],
      });
    }
    const endpointCheck = validateLoopbackMurakumoUrl(options.adapter.endpointUrl);
    if (!endpointCheck.ok) {
      return buildUnavailableAdvisory({
        forHandanScope: handanScope,
        enabled: true,
        refId,
        contentDigest,
        modelId: modelIdValue,
        context: contextValue,
        licenseGatePassed: true,
        failCode: "EGRESS_BLOCKED",
        reasons: [endpointCheck.reason ?? "non-loopback endpoint rejected"],
      });
    }
    const localText = [mail.subject ?? "", mail.text ?? ""].filter(Boolean).join("\n");
    const inferred = await options.adapter
      .infer({
        refId,
        contentDigest,
        modelId: modelIdValue,
        context: contextValue as AffectAllowedContext,
        textForLocalInference: localText,
      })
      .catch(() => null);
    rawScores = parseSignalScores(inferred);
    if (!rawScores) {
      return buildUnavailableAdvisory({
        forHandanScope: handanScope,
        enabled: true,
        refId,
        contentDigest,
        modelId: modelIdValue,
        context: contextValue,
        licenseGatePassed: true,
        failCode: "ADAPTER_UNAVAILABLE",
        reasons: ["loopback Murakumo adapter offline or returned invalid scores"],
      });
    }
  } else {
    return buildUnavailableAdvisory({
      forHandanScope: handanScope,
      enabled: true,
      refId,
      contentDigest,
      modelId: modelIdValue,
      context: contextValue,
      licenseGatePassed: true,
      failCode: "ADAPTER_DISABLED",
      reasons: ["no signal or enabled loopback adapter supplied"],
    });
  }

  // Gate 6: Advisory hints (proposal-only, never blocks mail send/receive)
  const elevatedUrgencyHint = rawScores.urgency >= ELEVATED_URGENCY_THRESHOLD;
  const tensionOrDistressHint =
    rawScores.arousal >= TENSION_AROUSAL_THRESHOLD && rawScores.valence <= TENSION_VALENCE_THRESHOLD;
  const recommendCarefulReviewOrTone = elevatedUrgencyHint || tensionOrDistressHint;
  const reasons: string[] = [];
  if (elevatedUrgencyHint) reasons.push("elevated-urgency-hint");
  if (tensionOrDistressHint) reasons.push("tension-or-distress-hint");
  if (reasons.length === 0) reasons.push("baseline-neutral-hint");

  const advisory: MailAffectHandanAdvisory = {
    schema: AFFECT_ADVISORY_SCHEMA,
    adr: AFFECT_ADVISORY_ADR,
    linearRef: AFFECT_ADVISORY_LINEAR,
    parentLinearRef: AFFECT_ADVISORY_PARENT_LINEAR,
    forHandanScope: handanScope,
    status: "available",
    epistemicStatus: "hypothesis",
    enabled: true,
    refId,
    contentDigest,
    modelId: modelIdValue,
    context: contextValue,
    licenseGatePassed: true,
    proposalOnly: true,
    authorityMutated: false,
    requiresOwnerMutated: false,
    holdMutated: false,
    rewardMutated: false,
    consentMutated: false,
    sendBlocked: false,
    piiExcluded: true,
    egressOff: true,
    r2Used: false,
    forensicTruthClaimForbidden: true,
    requiresHumanInterpretation: true,
    taxonomyReference: AFFECT_TAXONOMY_REFERENCE,
    elevatedUrgencyHint,
    tensionOrDistressHint,
    recommendCarefulReviewOrTone,
    signalSummary: rawScores,
    failCode: null,
    reasons,
  };

  // Final fail-closed ADR-0093 guard
  if (!assertAdvisoryDigestOnlyAndSecretFree(advisory)) {
    return buildUnavailableAdvisory({
      forHandanScope: handanScope,
      enabled: true,
      refId: "redacted",
      contentDigest,
      modelId: null,
      context: null,
      licenseGatePassed: false,
      failCode: "SECRET_OR_PII_FORBIDDEN",
      reasons: ["advisory output failed ADR-0093 digest-only secret/PII check"],
    });
  }

  return advisory;
}
