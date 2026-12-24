# おてがみの構成

## 1) いまの構成

- 画面: `src/` の React 19。
- 契約: `osdk/ontology-metadata.json` と生成 SDK `osdk/sdk/`。
- 保存: 端末内のオントロジーランタイム（端末ではアプリ内の 1 ファイル、ブラウザーでは localStorage）。
- 外との通信: なし。受信も送信もまだない。

境界は 1 つで、画面と、生成 OSDK を通した端末内の保存との間にある。

## 2) 以前の構成（もう使わない）

2026-04 から 2026-12-19 まで、このリポジトリには mailer.etzhayyim.com のサーバーの実装があった。
[#12](https://github.com/network-awai/app-otegami/pull/12) で消した（AWAI-241）。

| 以前の部品 | いまの状態 |
|---|---|
| 画面の Worker（`appview/mailer-mcp-component`、`wrangler.jsonc`、`src/app.ts`） | 消した。mailer.etzhayyim.com と dispatcher.etzhayyim.com は DNS に答えがない（2026-12-25 に確認） |
| 受信（Cloudflare Email Routing → `etzhayyim-email-relay` Worker → PDS、状態は KV） | このリポジトリに実装はなく、アプリは使わない。etzhayyim.com の MX は 2026-12-25 の時点でまだ Cloudflare Email Routing を指す。ゾーンと Worker はこのリポジトリの外にある |
| 送信（Resend） | 消した。アプリに送信の機能はない |
| wasm 部品 3 種（`etzhayyim-wasm-mailer-inbound-ml1nb0nd`、`etzhayyim-wasm-notify-nt4g5h6i`、`etzhayyim-wasm-resend-rs7j8k9l`） | あったのは説明ファイル `kotodama.jsonld` だけで、`component.wasm` の実体はこのリポジトリの履歴に一度もない。#12 で説明ファイルも消した。同じ名前の代わりの部品はない |
| 経路の判定（`aiueos/mailer_route.cljk` と `.wasm`） | 上の 3 種とは別の部品。消えた Worker の経路分岐を写した計算だけで、通信はしない。呼び出すものはない |

エージェント向けのメールの受け口は別のサービスで、
[app-itonami-mail-relay](https://github.com/cloud-itonami/app-itonami-mail-relay)（relay.itonami.cloud）が担う。
