# おてがみ (app-otegami)

おてがみは端末で動くメールアプリ。`src/` の React 19 画面と生成 OSDK
クライアント `osdk/sdk/`、端末内のオントロジーランタイムで構成する。サーバーは持たない。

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

## 受信と送信

どちらもまだない。このアプリは `MailDraft` を端末内に保存し、一覧・編集・削除するだけで、
メールの受け取りも送り出しもしない。

## 以前の構成（もう使わない）

このリポジトリは、Cloudflare Email Routing、PDS、Resend、KV を使う mailer.etzhayyim.com の
サーバーとして始まった。その実装は [#12](https://github.com/network-awai/app-otegami/pull/12)
（2026-12-19）で消した。何があり、いま何が残っているかは `TOPOLOGIES.md` の「以前の構成」に
1 か所だけ書く。新しいコードはその構成を前提にしない。
