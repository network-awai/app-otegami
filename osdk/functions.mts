// Query types (Functions) answering the main Mail questions. Pure, deterministic reads over the object store.
import { byNewest, executeQuery, normalizeEmail, type QueryImpl, type StoredRecord, type StoreView, type UserRuntime } from "./oac-kit.mts";
import { USER_MODEL } from "./user-model.mts";

const has = (list: unknown, value: unknown) => Array.isArray(list) && list.includes(value);

function threadsOf(view: StoreView, mailboxId: unknown): StoredRecord[] {
  return view.list("Thread").filter((t) => t.mailboxId === mailboxId);
}

function unreadInboxThreads(view: StoreView, mailboxId: unknown): StoredRecord[] {
  const unreadThreadIds = new Set(
    view
      .list("Message")
      .filter((m) => m.mailboxId === mailboxId && m.isRead === false && m.folder === "inbox")
      .map((m) => m.threadId),
  );
  return threadsOf(view, mailboxId)
    .filter((t) => t.folder === "inbox" && unreadThreadIds.has(t.threadId))
    .sort(byNewest("lastMessageAt", "threadId"));
}

export const QUERY_IMPLS: Readonly<Record<string, QueryImpl>> = {
  unreadThreads: (view, { mailboxId }) => unreadInboxThreads(view, mailboxId),
  unreadCount: (view, { mailboxId }) => unreadInboxThreads(view, mailboxId).length,
  threadsByLabel: (view, { mailboxId, labelId }) => {
    const viaMessages = new Set(
      view
        .list("Message")
        .filter((m) => m.mailboxId === mailboxId && m.folder !== "trashed" && has(m.labelIds, labelId))
        .map((m) => m.threadId),
    );
    return threadsOf(view, mailboxId)
      .filter((t) => t.folder !== "trashed" && (has(t.labelIds, labelId) || viaMessages.has(t.threadId)))
      .sort(byNewest("lastMessageAt", "threadId"));
  },
  searchMessages: (view, { mailboxId, sender, subject, after, before }) => {
    const senderNeedle = typeof sender === "string" ? normalizeEmail(sender) : undefined;
    const subjectNeedle = typeof subject === "string" ? subject.toLowerCase() : undefined;
    const afterMs = typeof after === "string" ? Date.parse(after) : undefined;
    const beforeMs = typeof before === "string" ? Date.parse(before) : undefined;
    return view
      .list("Message")
      .filter((m) => m.mailboxId === mailboxId && m.folder !== "trashed")
      .filter((m) => senderNeedle === undefined || m.senderPersonId === sender || normalizeEmail(String(m.senderAddress)).includes(senderNeedle))
      .filter((m) => subjectNeedle === undefined || String(m.subject).toLowerCase().includes(subjectNeedle))
      .filter((m) => afterMs === undefined || Date.parse(String(m.messageAt)) >= afterMs)
      .filter((m) => beforeMs === undefined || Date.parse(String(m.messageAt)) < beforeMs)
      .sort(byNewest("messageAt", "messageId"));
  },
  listDrafts: (view, { mailboxId }) =>
    view
      .list("Draft")
      .filter((d) => d.mailboxId === mailboxId && d.state === "editing")
      .sort(byNewest("updatedAt", "draftId")),
  messagesWithPerson: (view, { personId }) =>
    view
      .list("Message")
      .filter((m) => m.senderPersonId === personId || has(m.recipientPersonIds, personId))
      .sort(byNewest("messageAt", "messageId")),
};

export function runQuery(runtime: UserRuntime, apiName: string, params: Readonly<Record<string, unknown>>) {
  return executeQuery(USER_MODEL, QUERY_IMPLS, runtime, apiName, params);
}
