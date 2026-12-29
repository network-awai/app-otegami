import { useState, type ChangeEvent } from "react";
import { ActionButton, Dialog } from "@osdk/react-components/primitives";
import { Button, Field, Heading, Stack } from "@awai/ui/react";
import type { UnlockedKeyInfo } from "../mail/crypto.ts";
import type { OutboundConfig, OutboundProviderKind } from "../mail/outbound.ts";
import type { RelayHealthProbeResult } from "../mail/relayClient.ts";

export interface MailboxConnectDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly relayBaseUrl: string;
  readonly inboxId: string;
  readonly bearerKey: string;
  readonly onChangeRelay: (next: { relayBaseUrl: string; inboxId: string; bearerKey: string }) => void;
  readonly health: RelayHealthProbeResult | null;
  readonly checkingHealth: boolean;
  readonly onCheckHealth: () => void;
  readonly keyInfo: UnlockedKeyInfo | null;
  readonly onUnlockKey: (secretInput: string) => Promise<{ ok: boolean; detail: string }>;
  readonly onLockKey: () => void;
  readonly onSync: () => Promise<void>;
  readonly syncing: boolean;
  readonly outboundConfig: OutboundConfig;
  readonly onChangeOutbound: (next: OutboundConfig) => void;
}

const PROVIDER_OPTIONS: ReadonlyArray<{ value: OutboundProviderKind; label: string }> = [
  { value: "none", label: "未設定（下書きのみ）" },
  { value: "awai-relay-encrypted", label: "Awai暗号化リレー" },
  { value: "resend", label: "Resend連携" },
  { value: "ses", label: "SES連携" },
  { value: "smtp-bridge", label: "SMTPブリッジ" },
  { value: "gmail-api", label: "Gmail API" },
];

export function MailboxConnectDialog(props: MailboxConnectDialogProps) {
  const {
    isOpen,
    onClose,
    relayBaseUrl,
    inboxId,
    bearerKey,
    onChangeRelay,
    health,
    checkingHealth,
    onCheckHealth,
    keyInfo,
    onUnlockKey,
    onLockKey,
    onSync,
    syncing,
    outboundConfig,
    onChangeOutbound,
  } = props;

  const [keyInput, setKeyInput] = useState("");
  const [keyMessage, setKeyMessage] = useState<string | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  async function handleUnlock() {
    if (!keyInput.trim()) {
      setKeyError("秘密鍵を入力するか、ファイルを選んでください。");
      return;
    }
    setUnlocking(true);
    setKeyError(null);
    setKeyMessage(null);
    const candidate = keyInput;
    setKeyInput("");
    try {
      const result = await onUnlockKey(candidate);
      if (result.ok) setKeyMessage(result.detail);
      else setKeyError(result.detail);
    } finally {
      setUnlocking(false);
    }
  }

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUnlocking(true);
    setKeyError(null);
    setKeyMessage(null);
    try {
      const text = await file.text();
      const result = await onUnlockKey(text);
      if (result.ok) setKeyMessage(result.detail);
      else setKeyError(result.detail);
    } catch {
      setKeyError("鍵ファイルを読み込めませんでした。");
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          setKeyInput("");
          onClose();
        }
      }}
      title="接続と X25519 鍵設定"
      footer={
        <Button
          onClick={() => {
            setKeyInput("");
            onClose();
          }}
        >
          閉じる
        </Button>
      }
    >
      <Stack>
        <section className="otegami-dialog-section">
          <Heading level={3}>リレー接続（mail-relay）</Heading>
          <Field id="otegami-relay-url" label="リレー URL">
            <input
              id="otegami-relay-url"
              type="url"
              value={relayBaseUrl}
              onChange={(event) => onChangeRelay({ relayBaseUrl: event.target.value, inboxId, bearerKey })}
              placeholder="https://relay.itonami.cloud"
            />
          </Field>
          <Field id="otegami-inbox-id" label="受信箱 ID">
            <input
              id="otegami-inbox-id"
              type="text"
              autoComplete="off"
              value={inboxId}
              onChange={(event) => onChangeRelay({ relayBaseUrl, inboxId: event.target.value, bearerKey })}
              placeholder="inbox_..."
            />
          </Field>
          <Field id="otegami-bearer-key" label="リレー Bearer キー（端末メモリのみ保持）">
            <input
              id="otegami-bearer-key"
              type="password"
              autoComplete="off"
              value={bearerKey}
              onChange={(event) => onChangeRelay({ relayBaseUrl, inboxId, bearerKey: event.target.value })}
              placeholder="rk_..."
            />
          </Field>
          <p className="otegami-status-note">
            認証キーは localStorage に保存せず、このタブのメモリ内だけで扱います。
          </p>
          {health ? (
            <p className="otegami-status-note">
              ヘルス確認結果: {health.detail}
            </p>
          ) : null}
          <div className="otegami-actions">
            <Button variant="tonal" onClick={onCheckHealth} disabled={checkingHealth}>
              {checkingHealth ? "確認中…" : "リレー確認"}
            </Button>
            <ActionButton variant="primary" onClick={() => void onSync()} disabled={syncing}>
              {syncing ? "同期中…" : "受信箱を同期"}
            </ActionButton>
          </div>
        </section>

        <section className="otegami-dialog-section">
          <Heading level={3}>X25519 秘密鍵（ADR-0093）</Heading>
          {keyInfo ? (
            <div className="otegami-key-summary">
              <p>状態: 解除済み（非抽出 WebCrypto 鍵としてメモリ保持）</p>
              <p className="otegami-mono">Fingerprint: {keyInfo.pubFingerprint}</p>
              <p className="otegami-mono">DID: {keyInfo.didKey}</p>
              <Button
                variant="tonal"
                onClick={() => {
                  onLockKey();
                  setKeyMessage("鍵をロックし、メモリから破棄しました。");
                }}
              >
                鍵をロック
              </Button>
            </div>
          ) : (
            <>
              <p className="otegami-status-note">
                PKCS#8 / JWK / PEM / raw 形式に対応。入力内容は解除直後に消去され、サーバーへは渡りません。
              </p>
              <Field id="otegami-x25519-key" label="X25519 秘密鍵（端末内復号専用）">
                <textarea
                  id="otegami-x25519-key"
                  rows={3}
                  autoComplete="off"
                  spellCheck={false}
                  value={keyInput}
                  onChange={(event) => setKeyInput(event.target.value)}
                  placeholder="base64url PKCS#8 または OKP/X25519 JWK"
                />
              </Field>
              <Field id="otegami-x25519-file" label="鍵ファイルから読み込む">
                <input id="otegami-x25519-file" type="file" onChange={(event) => void handleFileSelect(event)} />
              </Field>
              <div className="otegami-actions">
                <ActionButton variant="primary" onClick={() => void handleUnlock()} disabled={unlocking}>
                  {unlocking ? "解除中…" : "鍵を解除する"}
                </ActionButton>
              </div>
            </>
          )}
          {keyMessage ? <p className="otegami-status-note" role="status">{keyMessage}</p> : null}
          {keyError ? <p className="otegami-error-text" role="alert">{keyError}</p> : null}
        </section>

        <section className="otegami-dialog-section">
          <Heading level={3}>外部プロバイダ / Gmail 連携</Heading>
          <p className="otegami-status-note">
            認証情報が無い場合は下書きのまま端末に残します。
          </p>
          <Field id="otegami-outbound-provider" label="プロバイダ">
            <select
              id="otegami-outbound-provider"
              value={outboundConfig.provider}
              onChange={(event) =>
                onChangeOutbound({
                  ...outboundConfig,
                  provider: event.target.value as OutboundProviderKind,
                })
              }
            >
              {PROVIDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
          {outboundConfig.provider === "awai-relay-encrypted" ? (
            <Field id="otegami-sender-address" label="差出人アドレス">
              <input
                id="otegami-sender-address"
                type="email"
                value={outboundConfig.senderAddress ?? ""}
                onChange={(event) =>
                  onChangeOutbound({
                    ...outboundConfig,
                    senderAddress: event.target.value,
                  })
                }
                placeholder="you@email.awai.network"
              />
            </Field>
          ) : null}
          {outboundConfig.provider !== "none" && outboundConfig.provider !== "awai-relay-encrypted" ? (
            <>
              <Field id="otegami-bridge-url" label="ブリッジ URL（HTTPS のみ）">
                <input
                  id="otegami-bridge-url"
                  type="url"
                  value={outboundConfig.bridgeEndpoint ?? ""}
                  onChange={(event) =>
                    onChangeOutbound({
                      ...outboundConfig,
                      bridgeEndpoint: event.target.value,
                    })
                  }
                  placeholder="https://bridge.awai.network/mail"
                />
              </Field>
              <Field id="otegami-bridge-cred" label="認証キー（端末メモリのみ保持）">
                <input
                  id="otegami-bridge-cred"
                  type="password"
                  autoComplete="off"
                  value={outboundConfig.apiCredential ?? ""}
                  onChange={(event) =>
                    onChangeOutbound({
                      ...outboundConfig,
                      apiCredential: event.target.value,
                    })
                  }
                />
              </Field>
              {outboundConfig.provider === "gmail-api" ? (
                <label className="otegami-check-label">
                  <input
                    type="checkbox"
                    checked={outboundConfig.gmailBridgeConnected === true}
                    onChange={(event) =>
                      onChangeOutbound({
                        ...outboundConfig,
                        gmailBridgeConnected: event.target.checked,
                      })
                    }
                  />
                  <span>Gmail ブリッジ連携を確認済み</span>
                </label>
              ) : null}
            </>
          ) : null}
        </section>
      </Stack>
    </Dialog>
  );
}
