# おてがみの構成

## 1) いまの構成

- 画面: `src/` の React 19（Web/PWA 静的バンドル `dist/` と Android Tauri 殻）。
- 契約: `osdk/ontology-metadata.json` と生成 SDK `osdk/sdk/`。
- 保存: 端末内のオントロジーランタイム（端末ではアプリ内の 1 ファイル `src-tauri/awai-journal`、ブラウザーでは localStorage）。秘密鍵やリレー Bearer キーは保存しない（ADR-0093）。
- 暗号化・同期（`src/mail/`）:
  - `relayClient.ts`: `https://relay.itonami.cloud`（変更可）への `/health` 確認・認証付き受信同期・クライアント側スレッド化・JMAP projection。
  - `crypto.ts` / `edn.ts`: `cloud-itonami/app-itonami-mail-relay` PR #30 互換の X25519 + HKDF-SHA256 + AES-256-GCM 封・復号、CIDv1 検証、Ed25519 receipt / P2P envelope 検証（純 WebCrypto・非抽出メモリ鍵）。
  - `outbound.ts`: Awai 暗号化リレー送信と外部ブリッジ（Resend / SES / SMTP / Gmail API）。認証情報や確認が無い場合は fail-closed で下書きを保持し、送信済みを偽装しない。
  - `hozonHandoff.ts`: `network-awai/app-hozon` への暗号化添付引き継ぎ契約（`awai.hozon.attachment-handoff.v1` / `OPEN_OBJECT`）。
  - `triage.ts`: 復号後の端末内 Manimani / `JUN-385` トリアージと引き継ぎマーカー。

### 既知の本番ギャップ（正直な境界）

- 2026-12-29 時点で `relay.itonami.cloud` の `GET /health` には CORS ヘッダーがなく、`OPTIONS /v1/inboxes/*/messages` は 404 を返すため、ブラウザーからクロスオリジンで直接呼ぶには `app-itonami-mail-relay` 側の CORS 対応か `awai.network` 側の同一オリジン proxy が必要。
- 受信箱 Bearer キー（`rk_...`）および X25519 秘密鍵は `AWAI-4747`（`RELAY_DIR` KV + Kagitaba）管理とし、クライアントには同梱しない。
- 外部送信プロバイダの認証情報および `ito` 連鎖署名が未設定の間は下書き専用で動作する。
- `awai.network/mail`・`mail.awai.network` への配信設定は `network-awai-apex` の責務。

## 2) 以前の構成（もう使わない）

2026-04 から 2026-12-19 まで、このリポジトリには mailer.etzhayyim.com のサーバーの実装があった。
[#12](https://github.com/network-awai/app-otegami/pull/12) で消した（AWAI-241）。

| 以前の部品 | いまの状態 |
|---|---|
| 画面の Worker（`appview/mailer-mcp-component`、`wrangler.jsonc`、`src/app.ts`） | 消した。mailer.etzhayyim.com と dispatcher.etzhayyim.com は DNS に答えがない（2026-12-25 に確認） |
| 受信（Cloudflare Email Routing → `etzhayyim-email-relay` Worker → PDS、状態は KV） | このリポジトリに実装はなく、アプリは使わない。etzhayyim.com の MX は 2026-12-25 の時点でまだ Cloudflare Email Routing を指す。ゾーンと Worker はこのリポジトリの外にある |
| 送信（Resend） | 消した。現行の `src/mail/outbound.ts` は認証情報未設定時に fail-closed で下書きを保持する |
| wasm 部品 3 種（`etzhayyim-wasm-mailer-inbound-ml1nb0nd`、`etzhayyim-wasm-notify-nt4g5h6i`、`etzhayyim-wasm-resend-rs7j8k9l`） | あったのは説明ファイル `kotodama.jsonld` だけで、`component.wasm` の実体はこのリポジトリの履歴に一度もない。#12 で説明ファイルも消した。同じ名前の代わりの部品はない |
| 経路の判定（`aiueos/mailer_route.cljk` と `.wasm`） | 上の 3 種とは別の部品。消えた Worker の経路分岐を写した計算だけで、通信はしない。呼び出すものはない |

エージェント向けのメールの受け口は別のサービスで、
[app-itonami-mail-relay](https://github.com/cloud-itonami/app-itonami-mail-relay)（relay.itonami.cloud）が担う。