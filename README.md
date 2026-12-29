# おてがみ (app-otegami) — Zero-Access Web/PWA & Android Mail Client

The mail client (`network.awai.otegami`, `ui://network.awai.otegami/app`) is a React 19 screen over the generated OSDK client (`@otegami/osdk`), using `OsdkProvider`, `OsdkThemeProvider`, `@osdk/react` hooks, `@osdk/react-components` primitives, and `@awai/ui/react`.

## Zero-access Web/PWA & relay modules (`src/mail/`)

- **Relay sync client (`src/mail/relayClient.ts`)**: targets configurable HTTPS base URL (default `https://relay.itonami.cloud`), probes `GET /health` and `GET /v1/dairi/channels`, and syncs authenticated inbox messages (`GET /v1/inboxes/{inbox}/messages`, `GET /v1/inboxes/{inbox}/messages/{msg}`) with cursor tracking, client-side threading, and JMAP Email projection. Blocks HTTP, SSRF private/loopback hosts, and `*.gftd.*`.
- **X25519 client decrypt & Ed25519 verification (`src/mail/crypto.ts`, `src/mail/edn.ts`)**: pure WebCrypto implementation byte-compatible with `cloud-itonami/app-itonami-mail-relay` PR #30 (`mail-relay.store.v1`, `awai-email-inbound.v1`, 1 MiB chunking, HKDF-SHA256, AES-256-GCM AAD/nonce, ciphertext-only CIDv1 `bafkrei...`, plaintext-digest verification, zero-leakage check, `mail-relay.receipt.v1`, and `itonami.mail.p2p-envelope.v1`). Private keys are held strictly in memory as non-extractable WebCrypto `CryptoKey`s (ADR-0093).
- **Fail-closed outbound adapter (`src/mail/outbound.ts`)**: supports encrypted Awai-to-Awai relay envelopes (client-side X25519 seal before POST) and provider bridges (Resend / SES / SMTP bridge / Gmail API). Unconfigured or credential-less dispatches never fake "sent" and keep drafts locally.
- **Hozon encrypted attachment handoff (`src/mail/hozonHandoff.ts`)**: seals attachments into `awai.hozon.attachment-handoff.v1` (`EncryptedFileRecord`, CIDv1 + SHA-256 + MIME + `OPEN_OBJECT` intent target, zero plaintext bytes).
- **Manimani / JUN-385 triage (`src/mail/triage.ts`)**: client-side classification (`action-required`, `ticket-travel`, `finance`, `unread-external`), entity extraction, and handoff marker creation.
- **Affect Signal advisory (`src/mail/affectAdvisory.ts`)**: default-OFF, strictly opt-in ADR-0037 / `AWAI-4619` advisory contract with KOTOBA-164 consent scope, EU AI Act Art. 5(1)(f) prohibited-context fail-closed checks, commercial-safe non-Hume model allowlist, digest-only ADR-0093 output (`piiExcluded: true`, `egressOff: true`, zero raw subject/body/headers/addresses), optional loopback-only Murakumo caller interface, and `proposalOnly: true` / `authorityMutated: false` / `sendBlocked: false` guarantees. Does not alter default mail UI or sending behavior.

## Screens and states

- Connection bar honestly displays Relay health (`未確認` / `稼働中` / `一部障害` / `到達不可`), Mailbox key (`ロック中` / `解除済み`), Outbound provider (`未設定（下書きのみ）` / `設定済み`), and Gmail bridge (`未接続` / `接続済み`).
- Sample/demo messages (`example.com` only) are never loaded automatically on boot; opt-in demo mode carries a visible `デモ / サンプル` badge and switches cleanly to live decrypted records on sync.
- Stored draft data that cannot be read is shown as an error, not as an empty list, and refuses overwrites.
- Creating, changing, and deleting drafts go through `useAction` (`VALIDATE_ONLY` -> `VALIDATE_AND_EXECUTE`). When outbound is unconfigured, no send action is exposed and no send consent is requested.

## Production Web/PWA build

```console
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run test:unit
pnpm run build
```

`pnpm run build` emits a self-contained static Web/PWA bundle in `dist/` (`index.html`, `app.js`, `style.css`, `manifest.webmanifest`, `icon.svg`, `assets/*`). Base path defaults to `./` and can be overridden with `OTEGAMI_BASE_PATH` (e.g., `/mail/`).
