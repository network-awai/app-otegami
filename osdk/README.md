<!-- Auto-generated from osdk/ontology.mts + osdk/ontology.oac.kotoba. Do not hand-edit. -->
# network-awai/app-otegami — Palantir OSDK & Kotoba OaC

- **Ontology RID**: `ri.ontology.main.ontology.network-awai-app-otegami-v1`
- **Display Name**: Otegamai Mail Ontology
- **Verification State**: `hypothesis`
- **Canonical Interface**: `gov.DomainGovernedArtifact` (zero local interface duplication)
- **Canonical Parent Target**: `oac.SekaiShushuDomain`
- **Cross-Ontology Links (2)**: `otegamiMailOntologyToRepositoryAnchor` -> `gov.RepositoryAnchor`, `otegamiMailOntologyToCanonicalParent` -> `oac.SekaiShushuDomain`
- **Indexed Markdown Artifacts**: 5 (`osdk/docs-manifest.oac.kotoba`)

## Local ObjectTypes (6)
- `MailRouteRule` (PK: `ruleId`) — Pure aiueos mailer route admission rule enforcing fail-closed JSON validation and zero plaintext fallback hosts.
- `MailThread` (PK: `threadId`) — A conversation thread grouping related mail messages within the otegamai mail system.
- `MailDraft` (PK: `draftId`) — An unsent draft message composed within the otegamai mail system.
- `OtehonVerificationRun` (PK: `runId`) — A recorded execution of the otehon local verification pipeline for repository integrity checks.
- `MailBinding` (PK: `bindingId`) — A binding record linking a mail route rule to a specific mailer component or WASM module.
- `MailLabel` (PK: `labelId`) — A user-defined label for categorising and filtering mail threads and messages.
