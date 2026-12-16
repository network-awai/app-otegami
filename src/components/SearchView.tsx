import { useState } from "react";
import type { ObjectSet } from "@osdk/client";
import { useOsdkFunction } from "@osdk/react";
import { type Message, searchMessages } from "@otegami/osdk";
import { useRoute } from "../app/services.tsx";
import { MessageResults } from "./MessageResults.tsx";

/** Search (searchMessages Function): sender, subject words and a date range. */
export function SearchView({ mailboxId }: { mailboxId: string }) {
  const route = useRoute();
  const [form, setForm] = useState({ sender: route.query.get("sender") ?? "", subject: route.query.get("subject") ?? "", after: "", before: "" });
  const [query, setQuery] = useState<typeof form | null>(route.query.get("sender") || route.query.get("subject") ? form : null);
  const toIso = (d: string, endOfDay = false) => (d ? new Date(`${d}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`).toISOString() : undefined);
  const params = query
    ? {
        mailboxId,
        ...(query.sender ? { sender: query.sender } : {}),
        ...(query.subject ? { subject: query.subject } : {}),
        ...(query.after ? { after: toIso(query.after) } : {}),
        ...(query.before ? { before: toIso(query.before, true) } : {}),
      }
    : { mailboxId };
  const result = useOsdkFunction(searchMessages, { params: params as never, dependsOn: ["Message"], enabled: Boolean(query) });
  return (
    <div className="awai-stack">
      <form
        className="o-search-form"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery({ ...form });
        }}
      >
        <div className="awai-search">
          <label htmlFor="s-subject" className="awai-sr-only">件名の言葉</label>
          <input id="s-subject" type="search" placeholder="件名で探す" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        </div>
        <div className="o-grid2">
          <div className="awai-field">
            <label htmlFor="s-sender">差出人</label>
            <input id="s-sender" className="o-input" value={form.sender} onChange={(e) => setForm({ ...form, sender: e.target.value })} placeholder="名前やアドレスの一部" />
          </div>
          <div className="awai-field">
            <label htmlFor="s-after">この日から</label>
            <input id="s-after" className="o-input" type="date" value={form.after} onChange={(e) => setForm({ ...form, after: e.target.value })} />
          </div>
          <div className="awai-field">
            <label htmlFor="s-before">この日まで</label>
            <input id="s-before" className="o-input" type="date" value={form.before} onChange={(e) => setForm({ ...form, before: e.target.value })} />
          </div>
        </div>
        <button type="submit" className="awai-button awai-button--primary">探す</button>
      </form>
      {query && <MessageResults set={result.data as ObjectSet<Message> | undefined} loading={result.isLoading} empty="見つかりませんでした。" />}
    </div>
  );
}
