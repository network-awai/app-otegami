export const ONTOLOGY_RID = "ri.ontology.itonami.ontology.app-otegami" as const;
export const ONTOLOGY_API_NAME = "app-otegami" as const;
export const ONTOLOGY_DISPLAY_NAME =
  "Awai Private Mail, Route Admission & Delivery Authority Ontology" as const;
export const ONTOLOGY_SUMMARY =
  "User ontology for network-awai/app-otegami (Mail): messages, threads, labels, drafts, attachments, signatures, filters and consent-gated sending on mailbox bindings, plus aiueos route rules, ciphertext-only E2EE envelopes, delivery authority snapshots and revocation receipts under ADR-2608130100, ADR-0093 and KOTOBA-164." as const;

// Repository-management ontology (separate namespace, separate SDK).
export const REPO_META_ONTOLOGY_RID = "ri.ontology.itonami.ontology.app-otegami-repo-meta" as const;
export const REPO_META_ONTOLOGY_API_NAME = "app-otegami-repo-meta" as const;
export const REPO_META_DISPLAY_NAME = "Otegami Repository Meta Ontology" as const;
export const REPO_META_SUMMARY =
  "Repository-management ontology for network-awai/app-otegami: typed otehon/verify-local.mts verification runs." as const;

/** Sibling-app object types referenced by api name (never copied). */
export const CROSS_APP_REFERENCES = {
  "renrakusaki.Person": { repo: "network-awai/app-renrakusaki", primaryKey: "personId" },
  "hozon.File": { repo: "network-awai/app-hozon", primaryKey: "fileId" },
} as const;

export const MAILER_VERSION = "0.2.0" as const;
export const MAILER_NSID_PREFIX = "ai.etzhayyim.apps.mailer." as const;
export const PRIVATE_MAIL_SCHEMA = "awai.mail/private-message-v1" as const;

export const AIUEOS_MAILER_ROUTE = {
  component: ":app/mailer-route",
  kind: ":app",
  trust: ":untrusted",
  source: "mailer_route.cljk",
  wasm: "mailer_route.wasm",
  entry: "main",
  exports: [":app/main", ":app/admission", ":app/fallback-ok", ":app/query-merge"] as const,
  effectsEmpty: true,
  memoryPages: 16,
  fuelLimit: 5_000_000,
} as const;

export const ROUTE_DECISIONS = ["dispatcher", "pds", "direct-read", "reject"] as const;
export type RouteDecision = (typeof ROUTE_DECISIONS)[number];

export const EMAIL_STATUS_TYPES = [
  "EMAIL_STATUS_TYPE_UNSPECIFIED",
  "EMAIL_STATUS_TYPE_QUEUED",
  "EMAIL_STATUS_TYPE_SENDING",
  "EMAIL_STATUS_TYPE_SENT",
  "EMAIL_STATUS_TYPE_DELIVERED",
  "EMAIL_STATUS_TYPE_BOUNCED",
  "EMAIL_STATUS_TYPE_FAILED",
] as const;
export type EmailStatusType = (typeof EMAIL_STATUS_TYPES)[number];

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const OPERATION_STATUSES = ["validated", "planned", "verified", "rejected"] as const;
export type OperationStatus = (typeof OPERATION_STATUSES)[number];

export const EXECUTION_PLANES = ["awai-vm-linux", "local-node24"] as const;
export type ExecutionPlane = (typeof EXECUTION_PLANES)[number];

export const REVOCATION_REASONS = [
  "user-requested",
  "key-compromise",
  "binding-superseded",
  "policy-violation",
] as const;
export type RevocationReason = (typeof REVOCATION_REASONS)[number];

export const GREEN_CROSS_POLICY = {
  adr: "ADR-2608130100",
  credentialCardAdr: "ADR-0093",
  egressPermitted: false,
  keychainProhibited: true,
  reservedPort: 8788,
  maxSnapshotBytes: 65_536,
  maxRecipients: 32,
  bccSupported: false,
} as const;
