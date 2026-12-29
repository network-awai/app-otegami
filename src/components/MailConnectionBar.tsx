import { Button } from "@awai/ui/react";
import type { UnlockedKeyInfo } from "../mail/crypto.ts";
import type { OutboundProviderStatus } from "../mail/outbound.ts";
import type { RelayHealthProbeResult } from "../mail/relayClient.ts";

export interface MailConnectionBarProps {
  readonly relayBaseUrl: string;
  readonly health: RelayHealthProbeResult | null;
  readonly checkingHealth: boolean;
  readonly keyInfo: UnlockedKeyInfo | null;
  readonly outboundStatus: OutboundProviderStatus;
  readonly mailboxMode: "none" | "demo" | "live";
  readonly lastSyncDetail: string | null;
  readonly syncing: boolean;
  readonly onCheckHealth: () => void;
  readonly onOpenConnect: () => void;
  readonly onLockKey: () => void;
  readonly onSync: () => void;
  readonly onToggleDemo: () => void;
}

function relayStatusLabel(health: RelayHealthProbeResult | null, checking: boolean): string {
  if (checking) return "確認中…";
  if (!health) return "未確認";
  switch (health.status) {
    case "live":
      return health.zeroAccess ? "稼働中（Zero-Access）" : "稼働中";
    case "degraded":
      return "一部障害";
    case "offline":
      return health.corsSuspected ? "到達不可（CORS要確認）" : "到達不可";
    case "error":
      return "設定エラー";
  }
}

function relayHostLabel(rawUrl: string): string {
  try {
    return new URL(rawUrl).host;
  } catch {
    return rawUrl || "未設定";
  }
}

export function MailConnectionBar(props: MailConnectionBarProps) {
  const {
    relayBaseUrl,
    health,
    checkingHealth,
    keyInfo,
    outboundStatus,
    mailboxMode,
    lastSyncDetail,
    syncing,
    onCheckHealth,
    onOpenConnect,
    onLockKey,
    onSync,
    onToggleDemo,
  } = props;

  return (
    <section className="otegami-status-panel" aria-label="接続と暗号鍵の状態">
      <div className="otegami-status-bar">
        <div className="otegami-status-chip" data-tone={health?.status === "live" ? "ok" : health?.status === "degraded" || health?.status === "offline" || health?.status === "error" ? "warn" : "neutral"}>
          <span className="otegami-status-key">リレー</span>
          <span className="otegami-status-val">{relayHostLabel(relayBaseUrl)}: {relayStatusLabel(health, checkingHealth)}</span>
        </div>
        <div className="otegami-status-chip" data-tone={keyInfo ? "ok" : "neutral"}>
          <span className="otegami-status-key">鍵 (X25519)</span>
          <span className="otegami-status-val">{keyInfo ? `解除済み (${keyInfo.shortFingerprint})` : "ロック中"}</span>
        </div>
        <div className="otegami-status-chip" data-tone={outboundStatus.configured ? "ok" : "neutral"}>
          <span className="otegami-status-key">外部連携</span>
          <span className="otegami-status-val">{outboundStatus.labelJa}</span>
        </div>
        <div className="otegami-status-chip" data-tone={outboundStatus.gmailConnected ? "ok" : "neutral"}>
          <span className="otegami-status-key">Gmail</span>
          <span className="otegami-status-val">{outboundStatus.gmailConnected ? "接続済み" : "未接続"}</span>
        </div>
      </div>

      <div className="otegami-status-actions">
        <Button variant="tonal" onClick={onCheckHealth} disabled={checkingHealth}>
          {checkingHealth ? "確認中…" : "リレー確認"}
        </Button>
        <Button variant="tonal" onClick={onOpenConnect}>
          {keyInfo ? "接続・鍵設定" : "鍵を解除"}
        </Button>
        {keyInfo ? (
          <Button variant="text" onClick={onLockKey}>
            ロック
          </Button>
        ) : null}
        <Button variant="text" onClick={onSync} disabled={syncing}>
          {syncing ? "同期中…" : "同期"}
        </Button>
        <Button variant="text" onClick={onToggleDemo}>
          {mailboxMode === "demo" ? "デモを閉じる" : "デモを見る"}
        </Button>
      </div>

      {mailboxMode === "demo" ? (
        <p className="otegami-badge-demo" role="status">
          デモ / サンプル表示中 — example.com の架空データです。実メールではありません。
        </p>
      ) : null}
      {mailboxMode === "live" ? (
        <p className="otegami-badge-live" role="status">
          ライブ復号済み — 端末内 X25519 で復号しました。
        </p>
      ) : null}
      {lastSyncDetail ? <p className="otegami-status-note">{lastSyncDetail}</p> : null}
    </section>
  );
}
