# おてがみ (app-otegami)

おてがみは端末で動く zero-access メールクライアント。`src/` の React 19 画面と生成 OSDK
クライアント `osdk/sdk/`、端末内のオントロジーランタイム、および `src/mail/` の WebCrypto /
リレー同期層で構成する。サーバーは持たない。

## Current Architecture

- 画面: `src/OtegamiScreen.tsx` と `src/components/*`。`@osdk/react` と
  `@osdk/react-components`、`@awai/ui/react` を使う。
- 暗号・同期・外部アダプター: `src/mail/`（`crypto.ts`, `edn.ts`, `relayClient.ts`,
  `outbound.ts`, `hozonHandoff.ts`, `triage.ts`, `demoFixtures.ts`）。
  `cloud-itonami/app-itonami-mail-relay` PR #30 互換の X25519 + HKDF-SHA256 + AES-256-GCM
  封・復号と Ed25519 receipt / P2P 検証を純 WebCrypto で実装。秘密鍵は非抽出メモリ鍵のみ（ADR-0093）。
- 契約: `osdk/ontology.mts`、`osdk/ontology-metadata.json`、`osdk/sdk/`。
  生成 SDK とオントロジーメタデータは画面・テスト・OSDK check が読む。
- データ: `src/osdk/generatedEngine.ts` が端末内 OSDK REST アダプターを提供し、
  端末では操作の記録をアプリ内の 1 つのファイルに書き、書き終えてから保存済みと表示する
  （`src-tauri/awai-journal`）。ブラウザーでは localStorage に保存する。外部送信は既定でオフ。
- 送信: `src/mail/outbound.ts` は認証情報または確認が無い場合 fail-closed で下書きを保持し、
  未設定状態では画面に送信ボタンを出さず送信の同意も求めない。
- Web/PWA ビルド: `vite.config.ts` が `dist/` に自己完結の静的バンドル（`index.html`, `app.js`,
  `style.css`, `manifest.webmanifest`, `icon.svg`）を出力する。base path は既定 `./`
  （`OTEGAMI_BASE_PATH` で変更可）。
- Android: `src-tauri/gen/android` が共有 `awai-system-bars` をビルドし、
  `MainActivity.kt` が `SystemBars.applyForUiMode` を呼ぶ。

## Architecture

| Component | Type | Role |
|---|---|---|
| **Otegami React screen** | React 19 | Connection status bar, mail list/detail, triage filter, drafts, and compose states |
| **Zero-access mail layer** | TypeScript / WebCrypto | X25519 decrypt, Ed25519 verify, relay sync, fail-closed outbound, Hozon handoff, Manimani triage |
| **Generated OSDK** | TypeScript SDK | Typed ontology objects, actions, and runtime contract |
| **On-device OSDK engine** | WebView / Browser runtime | Local ontology reads, validated actions, and storage |

## 以前の構成（もう使わない）

このリポジトリは、Cloudflare Email Routing、PDS、Resend、KV を使う mailer.etzhayyim.com の
サーバーとして始まった。その実装は [#12](https://github.com/network-awai/app-otegami/pull/12)
（2026-12-19）で消した。何があり、いま何が残っているかは `TOPOLOGIES.md` の「以前の構成」に
1 か所だけ書く。新しいコードはその構成を前提にしない。
