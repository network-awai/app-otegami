import { useEffect, useMemo, useRef, useState } from "react";
import type { Osdk } from "@osdk/client";
import { useOsdkAction, useOsdkObject, useOsdkObjects } from "@osdk/react";
import {
  Attachment,
  Label,
  Message,
  Thread,
  archiveMessage,
  archiveThread,
  deleteMessage,
  deleteThread,
  markMessageRead,
  markMessageUnread,
  markThreadRead,
  moveThreadToInbox,
  trashMessage,
  trashThread,
  updateMessageLabels,
  updateThreadLabels,
} from "@otegami/osdk";
import { back, fullDate, go, href, sizeText, useOpenApp, useRun, useServices } from "../app/services.tsx";
import { ConfirmDialog, Dialog } from "./Dialog.tsx";
import { useStartCompose } from "./Compose.tsx";

type MessageObj = Osdk.Instance<Message>;

export function ThreadView({ mailboxId, threadId }: { mailboxId: string; threadId: string }) {
  const { object: fresh, isLoading } = useOsdkObject(Thread, threadId);
  // Keep showing the thread while an action's cache invalidation refetches it, so open menus keep their state.
  const lastThread = useRef(fresh);
  if (fresh) lastThread.current = fresh;
  const thread = fresh ?? (isLoading && lastThread.current?.threadId === threadId ? lastThread.current : undefined);
  const { data: messages } = useOsdkObjects(Message, { where: { threadId }, orderBy: { messageAt: "asc" } });
  const run = useRun();
  const markRead = useOsdkAction(markThreadRead);
  const archive = useOsdkAction(archiveThread);
  const trash = useOsdkAction(trashThread);
  const restore = useOsdkAction(moveThreadToInbox);
  const destroy = useOsdkAction(deleteThread);
  const relabel = useOsdkAction(updateThreadLabels);
  const startCompose = useStartCompose(mailboxId);
  const [labelsOpen, setLabelsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const marked = useRef(false);

  const unread = (messages ?? []).some((m) => m.isRead === false);
  useEffect(() => {
    if (!thread || !unread || marked.current) return;
    marked.current = true;
    void markRead.applyAction({ objectToModifyParameter: threadId }).catch(() => {});
  }, [thread, unread, threadId, markRead]);

  if (!thread) return isLoading ? <p className="o-center awai-muted">読み込み中…</p> : <NotFound />;
  const last = messages?.[messages.length - 1];
  const folder = thread.folder;

  return (
    <div className="o-shell">
      <header className="o-appbar">
        <button type="button" className="o-icon-button" aria-label="戻る" onClick={() => back(href("inbox"))}>
          <span aria-hidden="true">←</span>
        </button>
        <div className="o-appbar-actions" role="toolbar" aria-label="この会話の操作">
          {folder === "inbox" ? (
            <button type="button" className="o-icon-button" aria-label="アーカイブ" onClick={() => void run(() => archive.applyAction({ objectToModifyParameter: threadId }), "アーカイブしました。").then((ok) => ok && back(href("inbox")))}>
              <span aria-hidden="true">🗄</span>
            </button>
          ) : (
            <button type="button" className="o-icon-button" aria-label="受信トレイに戻す" onClick={() => void run(() => restore.applyAction({ objectToModifyParameter: threadId }), "受信トレイに戻しました。")}>
              <span aria-hidden="true">📥</span>
            </button>
          )}
          {folder === "trashed" ? (
            <button type="button" className="o-icon-button" aria-label="完全に削除" onClick={() => setConfirmDelete(true)}>
              <span aria-hidden="true">✖</span>
            </button>
          ) : (
            <button type="button" className="o-icon-button" aria-label="ゴミ箱に移す" onClick={() => void run(() => trash.applyAction({ objectToModifyParameter: threadId }), "ゴミ箱に移しました。").then((ok) => ok && back(href("inbox")))}>
              <span aria-hidden="true">🗑</span>
            </button>
          )}
          <button type="button" className="o-icon-button" aria-label="ラベルを付ける" onClick={() => setLabelsOpen(true)}>
            <span aria-hidden="true">🏷</span>
          </button>
        </div>
      </header>
      <main className="o-main o-thread">
        <h1 className="o-thread-title awai-heading">{thread.subject}</h1>
        <ThreadLabels mailboxId={mailboxId} labelIds={thread.labelIds ?? []} />
        <ol className="o-messages" aria-label="この会話のメール">
          {(messages ?? []).map((m) => (
            <MessageCard key={m.messageId} message={m} mailboxId={mailboxId} />
          ))}
        </ol>
        {last && (
          <div className="o-row">
            <button type="button" className="awai-button awai-button--tonal" onClick={() => void startCompose({ replyTo: last })}>
              ↩ 返信
            </button>
            <button type="button" className="awai-button awai-button--tonal" onClick={() => void startCompose({ forward: last })}>
              ↪ 転送
            </button>
          </div>
        )}
      </main>
      {labelsOpen && (
        <LabelPicker
          mailboxId={mailboxId}
          selected={thread.labelIds ?? []}
          onClose={() => setLabelsOpen(false)}
          onSave={(labelIds) => run(() => relabel.applyAction({ objectToModifyParameter: threadId, labelIds }), "ラベルを変えました。").then(() => setLabelsOpen(false))}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          title="完全に削除しますか？"
          message="この会話のメールと添付ファイルの記録を消します。元に戻せません。"
          confirmLabel="完全に削除"
          destructive
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => void run(() => destroy.applyAction({ objectToDeleteParameter: threadId }), "完全に削除しました。").then((ok) => ok && go(href("folder", "trashed")))}
        />
      )}
    </div>
  );

}

function ThreadLabels({ mailboxId, labelIds }: { mailboxId: string; labelIds: readonly string[] }) {
  const { data: labels } = useOsdkObjects(Label, { where: { mailboxId } });
  const chips = (labels ?? []).filter((l) => labelIds.includes(l.labelId));
  if (chips.length === 0) return null;
  return (
    <p className="o-chips">
      {chips.map((l) => (
        <a key={l.labelId} className="o-chip" href={href("label", l.labelId)}>
          {l.name}
        </a>
      ))}
    </p>
  );
}

function NotFound() {
  return (
    <main className="awai-container">
      <p>このメールは見つかりません。</p>
      <a className="awai-button awai-button--text" href={href("inbox")}>
        受信トレイへ
      </a>
    </main>
  );
}

function MessageCard({ message: m, mailboxId }: { message: MessageObj; mailboxId: string }) {
  const { content } = useServices();
  const openApp = useOpenApp();
  const run = useRun();
  const unreadAct = useOsdkAction(markMessageUnread);
  const readAct = useOsdkAction(markMessageRead);
  const starAct = useOsdkAction(updateMessageLabels);
  const archiveAct = useOsdkAction(archiveMessage);
  const trashAct = useOsdkAction(trashMessage);
  const deleteAct = useOsdkAction(deleteMessage);
  const { data: attachments } = useOsdkObjects(Attachment, { where: { messageId: m.messageId } });
  const [menu, setMenu] = useState(false);
  const body = useMemo(() => content.getText(m.bodyCid) ?? m.snippet ?? "", [content, m.bodyCid, m.snippet]);
  const outbound = m.direction === "outbound";
  const pk = { objectToModifyParameter: m.messageId };

  const openSender = () => {
    if (m.senderPersonId) void openApp({ app: "renrakusaki", objectType: "Person", primaryKey: m.senderPersonId });
    else if (m.senderAddress) void openApp({ app: "renrakusaki", objectType: "mailto", primaryKey: m.senderAddress });
  };

  return (
    <li className="o-message awai-card" data-folder={m.folder}>
      <div className="o-message-head">
        <button type="button" className="o-link-button" onClick={openSender} aria-label={`${outbound ? "自分" : m.senderAddress} を連絡先で開く`}>
          <span className="o-avatar" aria-hidden="true">{outbound ? "自" : String(m.senderAddress).slice(0, 1).toUpperCase()}</span>
          <span>
            <span className="o-message-from">{outbound ? "自分" : m.senderAddress}</span>
            <span className="awai-caption awai-muted o-block">宛先: {(m.toAddresses ?? []).join("、")}{m.ccAddresses?.length ? `／Cc: ${m.ccAddresses.join("、")}` : ""}</span>
          </span>
        </button>
        <span className="awai-caption awai-muted">{fullDate(m.messageAt)}</span>
        <button type="button" className="o-icon-button" aria-pressed={m.isStarred === true} aria-label={m.isStarred ? "スターを外す" : "スターを付ける"} onClick={() => void run(() => starAct.applyAction({ ...pk, isStarred: !m.isStarred, labelIds: [...(m.labelIds ?? [])] }))}>
          <span aria-hidden="true">{m.isStarred ? "★" : "☆"}</span>
        </button>
        <button type="button" className="o-icon-button" aria-label="このメールの操作" aria-expanded={menu} onClick={() => setMenu((x) => !x)}>
          <span aria-hidden="true">⋮</span>
        </button>
      </div>
      {menu && (
        <div className="o-menu" role="group" aria-label="このメールの操作">
          {m.isRead ? (
            <button type="button" className="awai-button awai-button--text" onClick={() => void run(() => unreadAct.applyAction(pk), "未読にしました。")}>未読にする</button>
          ) : (
            <button type="button" className="awai-button awai-button--text" onClick={() => void run(() => readAct.applyAction(pk), "既読にしました。")}>既読にする</button>
          )}
          {m.folder !== "archived" && m.folder !== "trashed" && (
            <button type="button" className="awai-button awai-button--text" onClick={() => void run(() => archiveAct.applyAction(pk), "このメールをアーカイブしました。")}>このメールをアーカイブ</button>
          )}
          {m.folder !== "trashed" ? (
            <button type="button" className="awai-button awai-button--text" onClick={() => void run(() => trashAct.applyAction(pk), "このメールをゴミ箱に移しました。")}>このメールをゴミ箱へ</button>
          ) : (
            <button type="button" className="awai-button awai-button--text" data-destructive onClick={() => void run(() => deleteAct.applyAction({ objectToDeleteParameter: m.messageId }), "このメールを完全に削除しました。")}>このメールを完全に削除</button>
          )}
          {m.senderPersonId && (
            <a className="awai-button awai-button--text" href={href("person", m.senderPersonId)}>この人とのメール</a>
          )}
        </div>
      )}
      {m.deliveryState === "queued" && <p className="awai-status">送信待ち：この端末では外部への送信がオフのため、まだ送られていません。</p>}
      <div className="o-message-body">{body}</div>
      {(attachments ?? []).length > 0 && (
        <ul className="o-attachments" aria-label="添付ファイル">
          {attachments!.map((a) => (
            <li key={a.attachmentId}>
              <button type="button" className="o-attachment" onClick={() => void openApp({ app: "hozon", objectType: "File", primaryKey: String(a.fileId) })} aria-label={`${a.filename} をほぞんで開く`}>
                <span aria-hidden="true">📎</span>
                <span>{a.filename}</span>
                <span className="awai-caption awai-muted">{sizeText(a.sizeBytes)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <span hidden>{mailboxId}</span>
    </li>
  );
}

export function LabelPicker(props: { mailboxId: string; selected: readonly string[]; onClose: () => void; onSave: (ids: string[]) => void }) {
  const { data: labels } = useOsdkObjects(Label, { where: { mailboxId: props.mailboxId }, orderBy: { name: "asc" } });
  const [chosen, setChosen] = useState<string[]>([...props.selected]);
  return (
    <Dialog
      title="ラベル"
      onClose={props.onClose}
      actions={
        <>
          <button type="button" className="awai-button awai-button--text" onClick={props.onClose}>やめる</button>
          <button type="button" className="awai-button awai-button--primary" onClick={() => props.onSave(chosen)}>決定</button>
        </>
      }
    >
      <fieldset className="o-checks">
        <legend className="awai-sr-only">付けるラベル</legend>
        {(labels ?? []).map((l) => (
          <label key={l.labelId} className="o-check">
            <input
              type="checkbox"
              checked={chosen.includes(l.labelId)}
              onChange={(e) => setChosen((c) => (e.target.checked ? [...c, l.labelId] : c.filter((x) => x !== l.labelId)))}
            />
            <span>{l.name}</span>
          </label>
        ))}
      </fieldset>
    </Dialog>
  );
}
