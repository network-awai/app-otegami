import { useMemo } from "react";
import type { ObjectSet, Osdk } from "@osdk/client";
import { useObjectSet, useOsdkFunction, useOsdkObjects } from "@osdk/react";
import { Attachment, Label, Message, Thread, threadsByLabel, unreadThreads } from "@otegami/osdk";
import { href, shortDate, useServices } from "../app/services.tsx";

export type ListKind =
  | { type: "folder"; folder: "inbox" | "archived" | "trashed" | "spam" }
  | { type: "unread" }
  | { type: "starred" }
  | { type: "sent" }
  | { type: "label"; labelId: string };

type ThreadObj = Osdk.Instance<Thread>;

export function ThreadList({ mailboxId, kind }: { mailboxId: string; kind: ListKind }) {
  switch (kind.type) {
    case "folder":
      return <FolderThreads mailboxId={mailboxId} folder={kind.folder} />;
    case "unread":
      return <FunctionThreads mailboxId={mailboxId} labelId={undefined} />;
    case "label":
      return <FunctionThreads mailboxId={mailboxId} labelId={kind.labelId} />;
    case "starred":
      return <MessageThreads mailboxId={mailboxId} where={{ mailboxId, isStarred: true }} empty="スターを付けたメールはありません。" />;
    case "sent":
      return <MessageThreads mailboxId={mailboxId} where={{ mailboxId, direction: "outbound" }} empty="送ったメールはまだありません。" />;
  }
}

function FolderThreads({ mailboxId, folder }: { mailboxId: string; folder: "inbox" | "archived" | "trashed" | "spam" }) {
  const { data, isLoading } = useOsdkObjects(Thread, { where: { mailboxId, folder }, orderBy: { lastMessageAt: "desc" } });
  const empty = folder === "inbox" ? "受信トレイは空です。" : folder === "trashed" ? "ゴミ箱は空です。" : "メールはありません。";
  return <Threads mailboxId={mailboxId} threads={data} loading={isLoading} empty={empty} />;
}

/** Unread (unreadThreads) and label (threadsByLabel) views come from the ontology Functions. */
function FunctionThreads({ mailboxId, labelId }: { mailboxId: string; labelId?: string }) {
  const unread = useOsdkFunction(unreadThreads, { params: { mailboxId }, dependsOn: ["Thread", "Message"], enabled: !labelId });
  const byLabel = useOsdkFunction(threadsByLabel, { params: { mailboxId, labelId: labelId ?? "" }, dependsOn: ["Thread", "Message", "Label"], enabled: Boolean(labelId) });
  const set = (labelId ? byLabel.data : unread.data) as ObjectSet<Thread> | undefined;
  const { data, isLoading } = useObjectSet(set, {});
  const { data: labels } = useOsdkObjects(Label, { where: { mailboxId } });
  const label = labels?.find((l) => l.labelId === labelId);
  return (
    <>
      {label && <h2 className="o-section-title">{label.name}</h2>}
      <Threads mailboxId={mailboxId} threads={data as ThreadObj[] | undefined} loading={isLoading || (labelId ? byLabel.isLoading : unread.isLoading)} empty={labelId ? "このラベルのメールはありません。" : "未読のメールはありません。"} />
    </>
  );
}

function MessageThreads({ mailboxId, where, empty }: { mailboxId: string; where: Record<string, unknown>; empty: string }) {
  const { data: msgs, isLoading } = useOsdkObjects(Message, { where: where as never, orderBy: { messageAt: "desc" } });
  const ids = useMemo(() => [...new Set((msgs ?? []).filter((m) => m.folder !== "trashed").map((m) => m.threadId as string))], [msgs]);
  const { data: threads } = useOsdkObjects(Thread, { where: { mailboxId, threadId: { $in: ids.length ? ids : ["-"] } }, orderBy: { lastMessageAt: "desc" } });
  return <Threads mailboxId={mailboxId} threads={ids.length ? threads : []} loading={isLoading} empty={empty} />;
}

function Threads({ mailboxId, threads, loading, empty }: { mailboxId: string; threads: ThreadObj[] | undefined; loading: boolean; empty: string }) {
  const { now } = useServices();
  const { data: messages } = useOsdkObjects(Message, { where: { mailboxId }, orderBy: { messageAt: "desc" } });
  const { data: attachments } = useOsdkObjects(Attachment, {});
  const { data: labels } = useOsdkObjects(Label, { where: { mailboxId } });
  const byThread = useMemo(() => {
    const m = new Map<string, Array<Osdk.Instance<Message>>>();
    for (const msg of messages ?? []) {
      const list = m.get(msg.threadId as string) ?? [];
      list.push(msg);
      m.set(msg.threadId as string, list);
    }
    return m;
  }, [messages]);
  const withAttachment = useMemo(() => new Set((attachments ?? []).map((a) => a.messageId).filter(Boolean)), [attachments]);
  const labelName = new Map((labels ?? []).map((l) => [l.labelId, l]));

  if (!threads) return loading ? <p className="o-center awai-muted">読み込み中…</p> : null;
  if (threads.length === 0) return <p className="o-empty awai-muted">{empty}</p>;
  const today = now();
  return (
    <ul className="o-list" aria-label="メールの一覧">
      {threads.map((t) => {
        const msgs = byThread.get(t.threadId) ?? [];
        const latest = msgs[0];
        const unread = msgs.some((m) => m.isRead === false);
        const starred = msgs.some((m) => m.isStarred === true);
        const people = [...new Set(msgs.map((m) => (m.direction === "outbound" ? "自分" : String(m.senderAddress).split("@")[0])))].slice(0, 3).join("、");
        const clip = msgs.some((m) => withAttachment.has(m.messageId));
        return (
          <li key={t.threadId}>
            <a className="o-thread-row" href={href("thread", t.threadId)} data-unread={unread || undefined}>
              <span className="o-avatar" aria-hidden="true">
                {people.slice(0, 1).toUpperCase()}
              </span>
              <span className="o-thread-main">
                <span className="o-thread-top">
                  <span className="o-thread-from">
                    {people || "（差出人なし）"}
                    {msgs.length > 1 && <span className="awai-muted"> {msgs.length}</span>}
                  </span>
                  <span className="o-thread-date awai-caption">{shortDate(t.lastMessageAt, today)}</span>
                </span>
                <span className="o-thread-subject">
                  {unread && <span className="awai-sr-only">未読 </span>}
                  {t.subject}
                </span>
                <span className="o-thread-snippet awai-muted awai-caption">{latest?.snippet ?? ""}</span>
                <span className="o-chips">
                  {starred && <span className="o-chip" aria-label="スター付き">★</span>}
                  {clip && <span className="o-chip" aria-label="添付ファイルあり">📎</span>}
                  {(t.labelIds ?? []).map((id) => labelName.get(id)).filter(Boolean).map((l) => (
                    <span key={l!.labelId} className="o-chip">{l!.name}</span>
                  ))}
                </span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
