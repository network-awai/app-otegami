# おてがみ（Otegami）画面 — Ontology SDK だけで動くメール

状態: 第 1 版（2026-12-16, Bot item 1210 / codex:awai-apps-ui-osdk）。

## しくみ

| 層 | 実体 |
|---|---|
| 画面 | `src/components/*`（React 19, Awai UI トークン `vendor/awai-ui`） |
| データ | 生成 OSDK クライアント `osdk/sdk`（`@otegami/osdk`）を `@osdk/react` の `useOsdkObjects` / `useOsdkObject` / `useOsdkAction` / `useOsdkFunction` / `useObjectSet` で読み書きする |
| 端末内ランタイム | `src/osdk/localOntologyEngine.ts` — Foundry REST v2 の一部を `createClient` の `fetch` として端末内で実装（外部サーバーなし）。`osdk/oac-kit.mts` の `createUserRuntime` と `osdk/functions.mts` をそのまま使い、Action は VALIDATE_ONLY → VALIDATE_AND_EXECUTE で通す |
| 保存 | WebView の localStorage（`network.awai.otegami.ontology.v1`）。本文と署名は CID（CIDv1 raw sha256）で別に保存し、オントロジーには CID だけを入れる |

`@osdk/react` はそのまま使っている。薄いアダプターは「fetch を端末内エンジンに差し替える」部分だけで、フックの形は変えていない。

## 画面と Function / Action

- 受信トレイ、未読（`unreadThreads`, `unreadCount`）、スター付き、送信済み、アーカイブ、ゴミ箱、迷惑メール、ラベル別（`threadsByLabel`）
- 会話: 既読・未読、スター、ラベル、アーカイブ、ゴミ箱、完全に削除（メール 1 通ごとの操作もある）
- 作成・返信・転送: 下書きの自動保存、署名、添付。送信は KOTOBA-164 の同意画面を通す（`grant-transmission-consent` → `send-message` / `reply-to-message` / `forward-message`。失敗したら同意を取り消す）
- 検索（`searchMessages`）、下書き（`listDrafts`）、この人とのメール（`messagesWithPerson`）
- 設定: ラベル、署名、フィルタ、メールボックス、送信の同意

Function は 6/6、Action は 35/41。残りの 6 つ（`record-inbound-message`, `record-private-mail-envelope`, `record-revocation-receipt`, `register-delivery-authority-snapshot`, `register-mail-binding`, `register-mail-route-rule`）はホスト側の受信・配送の記録用なので、画面からは呼ばない。

## ほかのアプリへ（Awai Shell host v1）

画面は埋め込まない。Android intent `network.awai.intent.action.OPEN_OBJECT`（extras `network.awai.extra.OBJECT_TYPE` / `PRIMARY_KEY` / `VIEW` / `FROM`）で相手のアプリを開く。

- 差出人 → れんらくさきの `Person`、または `mailto`
- 添付 → ほぞんの `File`
- 受け取る: れんらくさきからの `renrakusaki.Person`（view `messages`）と `mailto`（view `compose`）

## 外部への送信

既定でオフ（Green-Cross）。AndroidManifest に INTERNET 権限はなく、CSP の `connect-src` は IPC だけ。送ったメールは「送信待ち」としてオントロジーに残る。

## ビルドと確認

```
pnpm install
pnpm run check            # OSDK + 型 + 画面テスト（happy-dom, 合成データ）
pnpm run build:android:vm # x86_64 debug APK（Cuttlefish 用）
pnpm run build:android    # aarch64 debug APK
```

debug 署名は兄弟アプリと同じ `~/.android/debug.keystore` を使う。release 署名はこの範囲外。
