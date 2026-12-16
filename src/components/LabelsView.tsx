import { useState } from "react";
import { useOsdkAction, useOsdkObjects } from "@osdk/react";
import { Label, createLabel, deleteLabel, updateLabel } from "@otegami/osdk";
import { href, useRun, useServices } from "../app/services.tsx";
import { ConfirmDialog, Dialog } from "./Dialog.tsx";

const VISIBILITY: Record<string, string> = { show: "いつも表示", "show-if-unread": "未読があるときだけ表示", hide: "表示しない" };
const COLORS = ["#1e50a2", "#2e7d32", "#b3261e", "#7b5800", "#6a1b9a", "#00696f"];

type Edit = { labelId?: string; name: string; color: string; visibility: string };

/** Create, rename, recolour and delete user labels; system labels are shown read-only. */
export function LabelsView({ mailboxId }: { mailboxId: string }) {
  const { newId } = useServices();
  const run = useRun();
  const { data: labels } = useOsdkObjects(Label, { where: { mailboxId }, orderBy: { name: "asc" } });
  const create = useOsdkAction(createLabel);
  const update = useOsdkAction(updateLabel);
  const remove = useOsdkAction(deleteLabel);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);

  const saveEdit = async () => {
    if (!edit) return;
    const ok = edit.labelId
      ? await run(() => update.applyAction({ objectToModifyParameter: edit.labelId!, name: edit.name.trim(), color: edit.color, visibility: edit.visibility } as never), "ラベルを変えました。")
      : await run(() => create.applyAction({ labelId: newId("label"), mailboxId, name: edit.name.trim(), kind: "user", color: edit.color, visibility: edit.visibility } as never), "ラベルを作りました。");
    if (ok) setEdit(null);
  };

  return (
    <div className="awai-stack">
      <button type="button" className="awai-button awai-button--primary" onClick={() => setEdit({ name: "", color: COLORS[0], visibility: "show" })}>
        ＋ 新しいラベル
      </button>
      <ul className="o-list" aria-label="ラベル">
        {(labels ?? []).map((l) => (
          <li key={l.labelId} className="o-row-item">
            <a className="o-label-row" href={href("label", l.labelId)}>
              <span className="o-dot" style={{ background: l.color ?? "var(--awai-muted)" }} aria-hidden="true" />
              <span>{l.name}</span>
              <span className="awai-caption awai-muted">{l.kind === "system" ? "最初からあるラベル" : VISIBILITY[l.visibility ?? "show"]}</span>
            </a>
            {l.kind !== "system" && (
              <>
                <button type="button" className="awai-button awai-button--text" aria-label={`${l.name} を編集`} onClick={() => setEdit({ labelId: l.labelId, name: l.name ?? "", color: l.color ?? COLORS[0], visibility: l.visibility ?? "show" })}>編集</button>
                <button type="button" className="awai-button awai-button--text" aria-label={`${l.name} を削除`} onClick={() => setDeleting({ id: l.labelId, name: l.name ?? "" })}>削除</button>
              </>
            )}
          </li>
        ))}
      </ul>
      {edit && (
        <Dialog
          title={edit.labelId ? "ラベルを編集" : "新しいラベル"}
          onClose={() => setEdit(null)}
          actions={
            <>
              <button type="button" className="awai-button awai-button--text" onClick={() => setEdit(null)}>やめる</button>
              <button type="button" className="awai-button awai-button--primary" disabled={!edit.name.trim()} onClick={() => void saveEdit()}>保存</button>
            </>
          }
        >
          <div className="awai-stack">
            <div className="awai-field">
              <label htmlFor="l-name">名前</label>
              <input id="l-name" className="o-input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </div>
            <fieldset className="o-colors">
              <legend className="awai-caption">色</legend>
              {COLORS.map((c, i) => (
                <label key={c} className="o-color">
                  <input type="radio" name="l-color" checked={edit.color === c} onChange={() => setEdit({ ...edit, color: c })} />
                  <span className="o-dot o-dot--big" style={{ background: c }} />
                  <span className="awai-sr-only">色 {i + 1}</span>
                </label>
              ))}
            </fieldset>
            <div className="awai-field">
              <label htmlFor="l-vis">メニューでの表示</label>
              <select id="l-vis" className="o-input" value={edit.visibility} onChange={(e) => setEdit({ ...edit, visibility: e.target.value })}>
                {Object.entries(VISIBILITY).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </div>
          </div>
        </Dialog>
      )}
      {deleting && (
        <ConfirmDialog
          title={`「${deleting.name}」を削除しますか？`}
          message="メールは消えません。メールとフィルタからこのラベルが外れます。"
          confirmLabel="削除"
          destructive
          onCancel={() => setDeleting(null)}
          onConfirm={() => void run(() => remove.applyAction({ objectToDeleteParameter: deleting.id } as never), "ラベルを削除しました。").then(() => setDeleting(null))}
        />
      )}
    </div>
  );
}
