import type { ObjectSet, Osdk } from "@osdk/client";
import { useObjectSet } from "@osdk/react";
import type { Message } from "@otegami/osdk";
import { href, shortDate, useServices } from "../app/services.tsx";

/** Lists the Message object set a Function returned (searchMessages, messagesWithPerson). */
export function MessageResults({ set, loading, empty }: { set: ObjectSet<Message> | undefined; loading: boolean; empty: string }) {
  const { now } = useServices();
  const { data, isLoading } = useObjectSet(set, {});
  const list = data as Array<Osdk.Instance<Message>> | undefined;
  if (!list) return loading || isLoading ? <p className="o-center awai-muted">探しています…</p> : null;
  if (list.length === 0) return <p className="o-empty awai-muted">{empty}</p>;
  const today = now();
  return (
    <ul className="o-list" aria-label="見つかったメール">
      {list.map((m) => (
        <li key={m.messageId}>
          <a className="o-thread-row" href={href("thread", String(m.threadId))} data-unread={m.isRead === false || undefined}>
            <span className="o-avatar" aria-hidden="true">{m.direction === "outbound" ? "自" : String(m.senderAddress).slice(0, 1).toUpperCase()}</span>
            <span className="o-thread-main">
              <span className="o-thread-top">
                <span className="o-thread-from">{m.direction === "outbound" ? "自分" : m.senderAddress}</span>
                <span className="o-thread-date awai-caption">{shortDate(m.messageAt, today)}</span>
              </span>
              <span className="o-thread-subject">{m.subject}</span>
              <span className="o-thread-snippet awai-muted awai-caption">{m.snippet ?? ""}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
