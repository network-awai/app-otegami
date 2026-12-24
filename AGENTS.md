# おてがみ (app-otegami)

mailer.etzhayyim.com の現在の画面は、`src/` の React 19 画面と生成 OSDK
クライアント `osdk/sdk/`、端末内のオントロジーランタイムで構成する。

## Current Architecture

- 画面: `src/OtegamiScreen.tsx` と `src/components/*`。`@osdk/react` と
  `@osdk/react-components`、`@awai/ui/react` を使う。
- 契約: `osdk/ontology.mts`、`osdk/ontology-metadata.json`、`osdk/sdk/`。
  生成 SDK とオントロジーメタデータは画面・テスト・OSDK check が読む。
- データ: `src/osdk/generatedEngine.ts` が端末内 OSDK REST アダプターを提供し、
  端末では操作の記録をアプリ内の 1 つのファイルに書き、書き終えてから保存済みと表示する
  （`src-tauri/awai-journal`）。ブラウザーでは localStorage に保存する。外部送信は既定でオフ。
- 送信: メールを送る機能はまだない。下書きを端末に保存するだけで、送信の同意も求めない。
  送信を作るときは canonical `kotoba-client-runtime` broker の同意を通す。
- Android: `src-tauri/gen/android` が共有 `awai-system-bars` をビルドし、
  `MainActivity.kt` が `SystemBars.applyForUiMode` を呼ぶ。

## Architecture

| Component | Type | Role |
|---|---|---|
| **Otegami React screen** | React 19 | Mail list, detail, search, labels, drafts, and compose states |
| **Generated OSDK** | TypeScript SDK | Typed ontology objects, actions, and runtime contract |
| **On-device OSDK engine** | WebView runtime | Local ontology reads, validated actions, and storage |

## Inbound Email Flow (CRITICAL)

```
External SMTP sender
  → CF Email Routing (MX: route{1,2,3}.mx.cloudflare.net, catch-all *@etzhayyim.com)
  → etzhayyim-email-relay Worker (account-level, email() handler)
  → worker.ts:
    1. Read raw MIME stream, parse headers/body
    2. PDS createRecord("inboundEmail", {from, to_local, subject, body_text, ...})
    3. Resolve DID: {handle}@etzhayyim.com → did:web:{handle}.etzhayyim.com
    4. PDS ai.etzhayyim.projector.createProjectConvo({participantDids, kind, name}) → convoId
    5. PDS ai.etzhayyim.projector.sendProjectMessage({convoId, text: formatted email})
    6. PDS createRecord("inboundEmailStatus", {status: "delivered", convo_id})
    7. Persist state to KV (emailCount, lastEmail)
```

**Known constraint**: CF Email Routing requires account-level Worker。email-relay は account-level Worker として `50-infra/cloudflare/workers/email-relay/` に配置。

## Outbound Email Flow

この画面からの送信はまだない。`MailDraft` を端末内に保存し、一覧・編集・削除する。

## DID Resolution

```
{handle}@etzhayyim.com  →  did:web:{handle}.etzhayyim.com
```

Convention-based。Alpha-start rule enforced (a-z 始まり)。

## Convo Delivery (CRITICAL)

W Protocol `ai.etzhayyim.convo` で配信:
- `ai.etzhayyim.projector.createProjectConvo({participantDids, kind, name})` — mailer DID と recipient DID の project convo 作成
- `ai.etzhayyim.projector.sendProjectMessage({convoId, text})` — メール内容をテキストメッセージとして送信
- yoro convo tab に通常メッセージとして表示 (recipient が AI Agent なら Murakumo LLM auto-reply)

## Infra

| Layer | Implementation | Location |
|---|---|---|
| **DNS** | MX (`route{1,2,3}.mx.cloudflare.net`), SPF, DMARC, Resend DKIM | `50-infra/pulumi/cloudflare/dns.ts` |
| **Email Routing** | Zone enable + catch-all → email-relay Worker | `50-infra/pulumi/cloudflare/email-routing.ts` |
| **email-relay** | Account-level Worker: email handler + PDS service binding + KV | `50-infra/cloudflare/workers/email-relay/` |

## Cost & Provider Selection

| Direction | Provider | Cost | Rationale |
|---|---|---|---|
| **Inbound** | **Cloudflare Email Routing** | **$0** | MX → email-relay Worker → PDS → convo。運用負荷ゼロ |

## Internal PDS Write Auth

`etzhayyim-email-relay` writes inbound mail through the PDS service binding. The
PDS worker currently requires the legacy internal trust header plus an HMAC:

```text
x-kotodama-verified: true
x-etzhayyim-internal-hmac: HMAC-SHA256("POST:/xrpc/{nsid}:{minute_epoch}", claim_settler_hmac)
```

The Worker binds Secrets Store `claim_settler_hmac` as
`SS_CLAIM_SETTLER_HMAC`. Without this header, inbound mail can reach the
Cloudflare Email Routing handler but PDS `com.atproto.repo.createRecord` returns
`401 AuthRequired` and no `ai.etzhayyim.apps.mailer.inboundEmail` record is visible.
| **Outbound** | **Resend Free** | **$0** (3K通/月) | DX 最良。SES は sandbox 解除の手間、SMTP 自作は deliverability 管理が割に合わない |

**Scale trigger**: 3K通/月超過 → Resend Pro ($20/mo, 50K通) or SES ($0.10/1K通) に切替検討。
