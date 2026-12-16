import type { ObjectSet, Osdk } from "@osdk/client";
import { useObjectSet, useOsdkAction, useOsdkFunction } from "@osdk/react";
import { type Draft, deleteDraft, listDrafts } from "@otegami/osdk";
import { href, shortDate, useRun, useServices } from "../app/services.tsx";

/** Drafts still being edited (listDrafts Function), newest change first. */
export function DraftsView({ mailboxId }: { mailboxId: string }) {
  const { now } = useServices();
  const run = useRun();
  const fn = useOsdkFunction(listDrafts, { params: { mailboxId }, dependsOn: ["Draft"] });
  const { data } = useObjectSet(fn.data as ObjectSet<Draft> | undefined, {});
  const remove = useOsdkAction(deleteDraft);
  const drafts = data as Array<Osdk.Instance<Draft>> | undefined;
  if (!drafts) return <p className="o-center awai-muted">読み込み中…</p>;
  if (drafts.length === 0) return <p className="o-empty awai-muted">下書きはありません。</p>;
  const today = now();
  return (
    <ul className="o-list" aria-label="下書き">
      {drafts.map((d) => (
        <li key={d.draftId} className="o-row-item">
          <a className="o-thread-row" href={href("compose", d.draftId)}>
            <span className="o-thread-main">
              <span className="o-thread-top">
                <span className="o-thread-from o-draft-mark">下書き</span>
                <span className="o-thread-date awai-caption">{shortDate(d.updatedAt, today)}</span>
              </span>
              <span className="o-thread-subject">{d.subject || "（件名なし）"}</span>
              <span className="o-thread-snippet awai-muted awai-caption">{(d.toAddresses ?? []).join("、") || "宛先なし"}</span>
            </span>
          </a>
          <button type="button" className="awai-button awai-button--text" aria-label={`下書き「${d.subject || "件名なし"}」を破棄`} onClick={() => void run(() => remove.applyAction({ objectToDeleteParameter: d.draftId } as never), "下書きを破棄しました。")}>
            破棄
          </button>
        </li>
      ))}
    </ul>
  );
}
