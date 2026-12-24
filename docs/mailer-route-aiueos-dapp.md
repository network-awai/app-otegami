# app-otegami（経路判定）— itonami（dapp）上の分散型設計

> **記録です。** この判定が写した Worker は 2026-12-19 に消えた（[#12](https://github.com/network-awai/app-otegami/pull/12)）。
> いまのアプリはこの経路を使わず、dispatcher にも PDS にも接続しない。いまの構成は `TOPOLOGIES.md`。

状態: 第 1 スライス実装（2026-10-20）。正本はこの文書。
追跡: Linear JUN-128（親 JUN-116）。

## 位置づけ

app-otegami は mailer.etzhayyim.com の面 —— dispatcher / PDS / direct read の
経路分岐を持つ XRPC/API プロキシ（businessLogic は kotodama の mailer.py、
BPMN 契約）。本スライスはその**経路分岐の判定**を判定コア化。

## このスライス: 経路判定コア

| 層 | 実体 | 状態 |
|---|---|---|
| 判定コア guest | `aiueos/mailer_route.cljk` — admission（`ai.etzhayyim.apps.mailer.` プレフィックス **かつ** GET/POST のときだけ mailer 経路、他は PDS / health・listBindings は direct read / JSON 不正は 400）/ **fallback-ok（平文 fallback 禁止 = fail closed）** / query-merge（body 優先） | **実装済み・実測** |
| 記述子 | `aiueos/mailer-route.edn` | **実装済み** |
| テスト | `aiueos/mailer_route.cljk` のゼロ引数 `test-*` — 判定コア内でプレフィックス / GET||POST / 400 InvalidJson / fallback 空 / query 補完条件を検証 | **実装済み・実測** |

実測: `amu test aiueos/mailer_route.cljk` → **21/21**（jvm-kir / js / wasm）。

## 正本の正確な規則（guest はこれに追従）

- **fallback は持たない**: dispatcher は公衆 `dispatcher.etzhayyim.com` のみ。
  平文 dev IP（sslip.io 等）へのフォールバックは撤去済み ——「primary が
  一時的 CF エラーを返すと生の error 520 を客に返していた」ことへの対策。
  guest の fallback-ok はこれを fail closed で判定。
- プレフィックス外の NSID や別メソッド（DELETE 等）は**エラーではなく
  PDS 経路**へ分岐。JSON 不正のみ 400 拒否。
- POST の空 body は {}。query は body に無いキーだけ補う（body 優先）。

## 実測メモ

現在の判定コアは `aiueos/mailer_route.cljk` とその `test-*` 関数だけを正本とする。

## 未実装境界

- dispatcher 転送の実体（`x-internal-trust` ヘッダ、失敗時のエラー集約）は
  host（ネットワーク）。
- sendEmail 等の業務判定（kotodama mailer.py / BPMN）は別スライス候補。
- wasm 面の判定。
- mon（DNA）化、aiueos session 載せ（fleet 共通）。
