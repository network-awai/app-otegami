import { useState } from "react";
import { Button, Heading, Stack } from "@awai/ui/react";
import type { DecryptedAttachment } from "../mail/crypto.ts";
import {
  dispatchHozonAttachmentHandoff,
  prepareHozonAttachmentHandoff,
  type HozonDispatchResult,
} from "../mail/hozonHandoff.ts";
import type { DecryptedMailView } from "../mail/relayClient.ts";
import {
  TRIAGE_LABELS_JA,
  type ManimaniHandoffMarker,
} from "../mail/triage.ts";

export interface DecryptedMessageDetailProps {
  readonly message: DecryptedMailView;
  readonly handoffMarker: ManimaniHandoffMarker | undefined;
  readonly onToggleManimani: (message: DecryptedMailView) => void;
  readonly recipientPubB64url?: string;
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function DecryptedMessageDetail(props: DecryptedMessageDetailProps) {
  const { message, handoffMarker, onToggleManimani, recipientPubB64url } = props;
  const [hozonResults, setHozonResults] = useState<Record<string, HozonDispatchResult>>({});
  const [hozonErrors, setHozonErrors] = useState<Record<string, string>>({});
  const [busyAttachment, setBusyAttachment] = useState<string | null>(null);

  async function handleHozonHandoff(att: DecryptedAttachment) {
    setBusyAttachment(att.filename);
    setHozonErrors((prev) => {
      const next = { ...prev };
      delete next[att.filename];
      return next;
    });
    try {
      const pubKey = recipientPubB64url;
      if (!att.bytes && !att.body) {
        throw new Error("添付バイト列が取得できていません。");
      }
      if (!pubKey) {
        throw new Error("ほぞん暗号化引き継ぎには受信者の X25519 公開鍵が必要です。");
      }
      const plaintextBytes = att.bytes ?? new TextEncoder().encode(att.body ?? "");
      const handoff = await prepareHozonAttachmentHandoff({
        kind: "plaintext-to-seal",
        filename: att.filename,
        mimeType: att.contentType,
        plaintextBytes,
        recipientId: message.recipientId,
        recipientPubB64url: pubKey,
        sourceMessageId: message.id,
        sourceInboxId: message.inbox || "local",
      });
      const result = await dispatchHozonAttachmentHandoff(handoff);
      setHozonResults((prev) => ({ ...prev, [att.filename]: result }));
    } catch (err) {
      setHozonErrors((prev) => ({
        ...prev,
        [att.filename]: err instanceof Error ? err.message : "ほぞん引き継ぎに失敗しました。",
      }));
    } finally {
      setBusyAttachment(null);
    }
  }

  const marked = handoffMarker?.handoffState === "queued-for-manimani";

  return (
    <article className="otegami-decrypted-detail">
      <Stack>
        <div className="otegami-detail-badges">
          {message.isDemo ? (
            <span className="otegami-pill otegami-pill--demo">デモ / サンプル</span>
          ) : (
            <span className="otegami-pill otegami-pill--live">ライブ復号済み</span>
          )}
          <span className="otegami-pill">custody: {message.custody}</span>
          {message.spf ? <span className="otegami-pill">SPF: {message.spf}</span> : null}
          {message.dkim ? <span className="otegami-pill">DKIM: {message.dkim}</span> : null}
          {message.dmarc ? <span className="otegami-pill">DMARC: {message.dmarc}</span> : null}
        </div>

        <Heading level={3}>{message.subject || "件名なし"}</Heading>

        <dl className="otegami-detail-meta">
          <div>
            <dt>差出人</dt>
            <dd>{message.from || "不明"}</dd>
          </div>
          <div>
            <dt>宛先</dt>
            <dd>{message.to.join(", ") || "不明"}</dd>
          </div>
          <div>
            <dt>受信日時</dt>
            <dd>{message.receivedAt || message.date || "未確認"}</dd>
          </div>
          <div>
            <dt>暗号文 CID</dt>
            <dd className="otegami-mono">{message.cid}</dd>
          </div>
          <div>
            <dt>署名検証</dt>
            <dd>
              {message.receiptVerification.present
                ? message.receiptVerification.valid
                  ? "Ed25519 レシート検証済み"
                  : `検証失敗 (${message.receiptVerification.reason ?? "invalid"})`
                : "レシートなし"}
            </dd>
          </div>
        </dl>

        <div className="otegami-message-body">{message.text || "（本文なし）"}</div>

        <section className="otegami-triage-box" aria-label="Manimani トリアージ">
          <div className="otegami-triage-head">
            <strong>Manimani / JUN-385 トリアージ</strong>
            <Button variant="tonal" onClick={() => onToggleManimani(message)}>
              {marked ? "引き継ぎマーク解除" : "Manimani へ引き継ぎマーク"}
            </Button>
          </div>
          <div className="otegami-triage-chips">
            {message.triage.categories.length > 0 ? (
              message.triage.categories.map((cat) => (
                <span key={cat} className="otegami-pill otegami-pill--triage">
                  {TRIAGE_LABELS_JA[cat]}
                </span>
              ))
            ) : (
              <span className="otegami-pill">通常メール</span>
            )}
            {marked ? <span className="otegami-pill otegami-pill--marked">引き継ぎ待ち</span> : null}
          </div>
          {message.triage.entities.length > 0 ? (
            <ul className="otegami-entity-list">
              {message.triage.entities.map((entity) => (
                <li key={`${entity.kind}:${entity.value}`}>
                  <span>{entity.label}: </span>
                  <strong>{entity.value}</strong>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {message.attachments.length > 0 ? (
          <section className="otegami-attachments-box" aria-label="添付ファイルとほぞん連携">
            <strong>添付ファイル（暗号化引き継ぎ）</strong>
            <ul className="otegami-attachment-list">
              {message.attachments.map((att) => {
                const res = hozonResults[att.filename];
                const err = hozonErrors[att.filename];
                return (
                  <li key={att.filename} className="otegami-attachment-row">
                    <div>
                      <strong>{att.filename}</strong>
                      <p className="otegami-status-note">
                        {att.contentType} / {formatBytes(att.size)}
                      </p>
                    </div>
                    <Button
                      variant="tonal"
                      disabled={busyAttachment === att.filename}
                      onClick={() => void handleHozonHandoff(att)}
                    >
                      {busyAttachment === att.filename ? "暗号化中…" : "ほぞんへ暗号化引き継ぎ"}
                    </Button>
                    {res ? (
                      <p className="otegami-hozon-receipt otegami-mono" role="status">
                        {res.mode === "android-open-object"
                          ? res.ok
                            ? `ほぞんを起動しました: ${res.handoff.encryptedBlob.encryptedRecordId}`
                            : `起動失敗: ${res.reason}`
                          : `引き継ぎ準備完了: ${res.handoff.encryptedBlob.encryptedRecordId} / CID ${res.handoff.encryptedBlob.cid}`}
                      </p>
                    ) : null}
                    {err ? (
                      <p className="otegami-error-text" role="alert">
                        {err}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </Stack>
    </article>
  );
}
