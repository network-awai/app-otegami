/**
 * Client-side Manimani / JUN-385 triage metadata classifier and handoff marker.
 *
 * Runs strictly on already-decrypted client memory records. Zero outbound calls.
 * Optional opt-in Affect Signal advisory (default-OFF, ADR-0037 / AWAI-4619) lives
 * in `./affectAdvisory.ts`; it is strictly digest-only, proposal-only, and non-blocking.
 */

import type { MailAffectHandanAdvisory } from "./affectAdvisory.ts";

export type TriageCategory = "action-required" | "ticket-travel" | "finance" | "unread-external";
export type TriagePriority = "high" | "normal" | "low";

export interface TriageEntity {
  readonly kind: "domain" | "amount" | "date" | "reference" | "attachment" | "person";
  readonly label: string;
  readonly value: string;
}

export interface TriageMetadata {
  readonly categories: readonly TriageCategory[];
  readonly priority: TriagePriority;
  readonly entities: readonly TriageEntity[];
  readonly summary: string;
}

export interface ManimaniHandoffMarker {
  readonly schema: "awai.manimani.triage-handoff.v1";
  readonly issueRef: "JUN-385";
  readonly messageId: string;
  readonly threadId: string;
  readonly categories: readonly TriageCategory[];
  readonly priority: TriagePriority;
  readonly entities: readonly TriageEntity[];
  readonly handoffState: "unmarked" | "queued-for-manimani";
  readonly markedAt?: string;
  readonly summary: string;
  readonly affectAdvisory?: MailAffectHandanAdvisory;
}

export const TRIAGE_LABELS_JA: Record<TriageCategory, string> = {
  "action-required": "要対応",
  "ticket-travel": "チケット・移動",
  finance: "お金・請求",
  "unread-external": "外部・未読",
};

const INTERNAL_DOMAINS = new Set([
  "awai.network",
  "email.awai.network",
  "itonami.cloud",
  "mail.itonami.cloud",
]);

const ACTION_KEYWORDS = [
  "至急",
  "要対応",
  "期限",
  "返信",
  "ご確認",
  "承認",
  "締切",
  "提出",
  "action required",
  "please review",
  "urgent",
  "deadline",
  "rsvp",
  "approve",
];

const TRAVEL_KEYWORDS = [
  "予約",
  "航空券",
  "新幹線",
  "搭乗",
  "ホテル",
  "乗車券",
  "チケット",
  "便名",
  "flight",
  "itinerary",
  "boarding",
  "hotel",
  "ticket",
  "reservation",
  "booking",
];

const FINANCE_KEYWORDS = [
  "領収書",
  "請求書",
  "明細",
  "振込",
  "支払",
  "決済",
  "カード",
  "税",
  "invoice",
  "receipt",
  "payment",
  "billing",
  "statement",
  "refund",
  "tax",
];

function extractDomain(address: string): string | null {
  const angleMatch = /<([^>]+)>/.exec(address);
  const email = (angleMatch?.[1] ?? address).trim().toLowerCase();
  const at = email.lastIndexOf("@");
  if (at < 0 || at === email.length - 1) return null;
  return email.slice(at + 1);
}

function isInternalDomain(domain: string | null): boolean {
  if (!domain) return false;
  if (INTERNAL_DOMAINS.has(domain)) return true;
  for (const internal of INTERNAL_DOMAINS) {
    if (domain.endsWith(`.${internal}`)) return true;
  }
  return false;
}

function pushUniqueEntity(list: TriageEntity[], seen: Set<string>, entity: TriageEntity): void {
  const key = `${entity.kind}:${entity.value}`;
  if (seen.has(key)) return;
  seen.add(key);
  list.push(entity);
}

export function classifyMailTriage(mail: {
  readonly id: string;
  readonly threadId: string;
  readonly from: string;
  readonly subject: string;
  readonly text: string;
  readonly receivedAt: string;
  readonly isRead: boolean;
  readonly attachments?: readonly { readonly filename: string }[];
}): TriageMetadata {
  const haystack = `${mail.subject}\n${mail.text}`.toLowerCase();
  const categories: TriageCategory[] = [];
  const entities: TriageEntity[] = [];
  const seen = new Set<string>();

  if (ACTION_KEYWORDS.some((kw) => haystack.includes(kw))) {
    categories.push("action-required");
  }
  if (TRAVEL_KEYWORDS.some((kw) => haystack.includes(kw))) {
    categories.push("ticket-travel");
  }
  if (FINANCE_KEYWORDS.some((kw) => haystack.includes(kw))) {
    categories.push("finance");
  }

  const domain = extractDomain(mail.from);
  if (!mail.isRead && domain && !isInternalDomain(domain)) {
    categories.push("unread-external");
  }

  if (domain) {
    pushUniqueEntity(entities, seen, { kind: "domain", label: "差出人ドメイン", value: domain });
  }

  const combined = `${mail.subject}\n${mail.text}`;
  for (const match of combined.matchAll(/(?:¥[\d,]+|[\d,]+円|\$[\d,.]+|USD\s*[\d,.]+)/g)) {
    pushUniqueEntity(entities, seen, { kind: "amount", label: "金額", value: match[0] });
  }
  for (const match of combined.matchAll(/202\d[-/年]\d{1,2}[-/月]\d{1,2}日?/g)) {
    pushUniqueEntity(entities, seen, { kind: "date", label: "日付", value: match[0] });
  }
  for (const match of combined.matchAll(/(?:\bINV-[A-Z0-9-]+\b|\bPNR[:\s]+[A-Z0-9]{5,8}\b|#[A-Z0-9-]{4,})/gi)) {
    pushUniqueEntity(entities, seen, { kind: "reference", label: "参照番号", value: match[0] });
  }
  for (const att of mail.attachments ?? []) {
    pushUniqueEntity(entities, seen, { kind: "attachment", label: "添付", value: att.filename });
  }

  const priority: TriagePriority = categories.includes("action-required")
    ? "high"
    : categories.includes("finance") || categories.includes("ticket-travel")
      ? "normal"
      : "low";

  const summaryLabels = categories.map((c) => TRIAGE_LABELS_JA[c]);
  const summary = summaryLabels.length > 0 ? summaryLabels.join(" / ") : "通常メール";

  return {
    categories,
    priority,
    entities: entities.slice(0, 12),
    summary,
  };
}

export function createManimaniHandoffMarker(
  mail: { readonly id: string; readonly threadId: string },
  triage: TriageMetadata,
  markNow: boolean = true,
  nowIso: string = new Date().toISOString(),
  affectAdvisory?: MailAffectHandanAdvisory,
): ManimaniHandoffMarker {
  const attachAdvisory =
    affectAdvisory !== undefined &&
    affectAdvisory.status === "available" &&
    affectAdvisory.proposalOnly === true &&
    affectAdvisory.piiExcluded === true;
  return {
    schema: "awai.manimani.triage-handoff.v1",
    issueRef: "JUN-385",
    messageId: mail.id,
    threadId: mail.threadId,
    categories: [...triage.categories],
    priority: triage.priority,
    entities: [...triage.entities],
    handoffState: markNow ? "queued-for-manimani" : "unmarked",
    ...(markNow ? { markedAt: nowIso } : {}),
    summary: triage.summary,
    ...(attachAdvisory ? { affectAdvisory } : {}),
  };
}
