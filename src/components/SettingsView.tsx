import { useState } from "react";
import { useOsdkAction, useOsdkObject, useOsdkObjects } from "@osdk/react";
import {
  Label,
  MailBinding,
  MailFilter,
  Signature,
  TransmissionConsent,
  createMailFilter,
  createSignature,
  deleteMailBinding,
  deleteMailFilter,
  deleteSignature,
  revokeTransmissionConsent,
  updateMailBinding,
  updateMailFilter,
  updateSignature,
} from "@otegami/osdk";
import { fullDate, useRun, useServices } from "../app/services.tsx";
import { ConfirmDialog, Dialog } from "./Dialog.tsx";

export function SettingsView({ mailboxId }: { mailboxId: string }) {
  return (
    <div className="awai-stack">
      <MailboxSection mailboxId={mailboxId} />
      <SignatureSection mailboxId={mailboxId} />
      <FilterSection mailboxId={mailboxId} />
      <ConsentSection mailboxId={mailboxId} />
    </div>
  );
}

function MailboxSection({ mailboxId }: { mailboxId: string }) {
  const run = useRun();
  const { object: mb } = useOsdkObject(MailBinding, mailboxId);
  const toggle = useOsdkAction(updateMailBinding);
  const remove = useOsdkAction(deleteMailBinding);
  const [confirm, setConfirm] = useState(false);
  if (!mb) return null;
  return (
    <section className="awai-card" aria-labelledby="set-mb">
      <h2 id="set-mb" className="awai-heading">メールボックス</h2>
      <p>{mb.aliasAddress}</p>
      <label className="o-check">
        <input type="checkbox" checked={mb.isActive === true} onChange={(e) => void run(() => toggle.applyAction({ objectToModifyParameter: mailboxId, isActive: e.target.checked } as never), e.target.checked ? "使えるようにしました。" : "止めました。")} />
        <span>このメールボックスを使う</span>
      </label>
      <button type="button" className="awai-button awai-button--text" onClick={() => setConfirm(true)}>メールボックスを削除</button>
      {confirm && (
        <ConfirmDialog
          title="メールボックスを削除しますか？"
          message="メールや下書きが残っている間は削除できません。"
          confirmLabel="削除"
          destructive
          onCancel={() => setConfirm(false)}
          onConfirm={() => void run(() => remove.applyAction({ objectToDeleteParameter: mailboxId } as never), "メールボックスを削除しました。").then(() => setConfirm(false))}
        />
      )}
    </section>
  );
}

type SigEdit = { signatureId?: string; name: string; text: string; isDefault: boolean };

function SignatureSection({ mailboxId }: { mailboxId: string }) {
  const { content, newId } = useServices();
  const run = useRun();
  const { data: sigs } = useOsdkObjects(Signature, { where: { mailboxId }, orderBy: { name: "asc" } });
  const create = useOsdkAction(createSignature);
  const update = useOsdkAction(updateSignature);
  const remove = useOsdkAction(deleteSignature);
  const [edit, setEdit] = useState<SigEdit | null>(null);
  const save = async () => {
    if (!edit) return;
    const contentCid = content.putText(edit.text);
    const ok = edit.signatureId
      ? await run(() => update.applyAction({ objectToModifyParameter: edit.signatureId!, name: edit.name, contentCid, isDefault: edit.isDefault } as never), "署名を保存しました。")
      : await run(() => create.applyAction({ signatureId: newId("sig"), mailboxId, name: edit.name, contentCid, isDefault: edit.isDefault } as never), "署名を作りました。");
    if (ok) setEdit(null);
  };
  return (
    <section className="awai-card" aria-labelledby="set-sig">
      <h2 id="set-sig" className="awai-heading">署名</h2>
      <ul className="o-plain">
        {(sigs ?? []).map((s) => (
          <li key={s.signatureId} className="o-row-item">
            <span>{s.name}{s.isDefault ? "（いつも使う）" : ""}</span>
            <button type="button" className="awai-button awai-button--text" aria-label={`署名 ${s.name} を編集`} onClick={() => setEdit({ signatureId: s.signatureId, name: s.name ?? "", text: content.getText(s.contentCid) ?? "", isDefault: s.isDefault === true })}>編集</button>
            <button type="button" className="awai-button awai-button--text" aria-label={`署名 ${s.name} を削除`} onClick={() => void run(() => remove.applyAction({ objectToDeleteParameter: s.signatureId } as never), "署名を削除しました。")}>削除</button>
          </li>
        ))}
      </ul>
      <button type="button" className="awai-button awai-button--tonal" onClick={() => setEdit({ name: "", text: "", isDefault: (sigs ?? []).length === 0 })}>＋ 署名を作る</button>
      {edit && (
        <Dialog
          title={edit.signatureId ? "署名を編集" : "署名を作る"}
          onClose={() => setEdit(null)}
          actions={
            <>
              <button type="button" className="awai-button awai-button--text" onClick={() => setEdit(null)}>やめる</button>
              <button type="button" className="awai-button awai-button--primary" disabled={!edit.name.trim() || !edit.text.trim()} onClick={() => void save()}>保存</button>
            </>
          }
        >
          <div className="awai-stack">
            <div className="awai-field">
              <label htmlFor="sig-name">名前</label>
              <input id="sig-name" className="o-input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </div>
            <div className="awai-field">
              <label htmlFor="sig-text">署名の文</label>
              <textarea id="sig-text" className="o-input o-textarea" rows={4} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} />
            </div>
            <label className="o-check">
              <input type="checkbox" checked={edit.isDefault} onChange={(e) => setEdit({ ...edit, isDefault: e.target.checked })} />
              <span>新しいメールでいつも使う</span>
            </label>
          </div>
        </Dialog>
      )}
    </section>
  );
}

type FilterEdit = {
  filterId?: string;
  criteriaFrom: string;
  criteriaTo: string;
  criteriaSubject: string;
  criteriaHasWords: string;
  criteriaHasAttachment: boolean;
  addLabelId: string;
  archive: boolean;
  markRead: boolean;
  star: boolean;
  trash: boolean;
  isEnabled: boolean;
};

const EMPTY_FILTER: FilterEdit = { criteriaFrom: "", criteriaTo: "", criteriaSubject: "", criteriaHasWords: "", criteriaHasAttachment: false, addLabelId: "", archive: false, markRead: false, star: false, trash: false, isEnabled: true };

function describeFilter(f: Record<string, unknown>, labels: Map<string, string>): string {
  const when = [
    f.criteriaFrom && `差出人「${f.criteriaFrom}」`,
    f.criteriaTo && `宛先「${f.criteriaTo}」`,
    f.criteriaSubject && `件名「${f.criteriaSubject}」`,
    f.criteriaHasWords && `本文に「${f.criteriaHasWords}」`,
    f.criteriaHasAttachment && "添付あり",
  ].filter(Boolean).join("・");
  const then = [
    ...((f.addLabelIds as string[] | undefined) ?? []).map((id) => `ラベル「${labels.get(id) ?? id}」`),
    f.archive && "アーカイブ",
    f.markRead && "既読",
    f.star && "スター",
    f.trash && "ゴミ箱",
  ].filter(Boolean).join("・");
  return `${when} → ${then}`;
}

function FilterSection({ mailboxId }: { mailboxId: string }) {
  const { newId } = useServices();
  const run = useRun();
  const { data: filters } = useOsdkObjects(MailFilter, { where: { mailboxId } });
  const { data: labels } = useOsdkObjects(Label, { where: { mailboxId }, orderBy: { name: "asc" } });
  const create = useOsdkAction(createMailFilter);
  const update = useOsdkAction(updateMailFilter);
  const remove = useOsdkAction(deleteMailFilter);
  const [edit, setEdit] = useState<FilterEdit | null>(null);
  const labelNames = new Map((labels ?? []).map((l) => [l.labelId, l.name ?? ""]));
  const save = async () => {
    if (!edit) return;
    const { filterId, addLabelId, ...rest } = edit;
    const params = { ...rest, addLabelIds: addLabelId ? [addLabelId] : [] };
    const ok = filterId
      ? await run(() => update.applyAction({ objectToModifyParameter: filterId, ...params } as never), "フィルタを保存しました。")
      : await run(() => create.applyAction({ filterId: newId("filter"), mailboxId, ...params } as never), "フィルタを作りました。");
    if (ok) setEdit(null);
  };
  const box = (key: keyof FilterEdit, text: string) => (
    <label className="o-check">
      <input type="checkbox" checked={Boolean(edit?.[key])} onChange={(e) => setEdit(edit && { ...edit, [key]: e.target.checked })} />
      <span>{text}</span>
    </label>
  );
  const text = (key: keyof FilterEdit, label: string) => (
    <div className="awai-field">
      <label htmlFor={`f-${key}`}>{label}</label>
      <input id={`f-${key}`} className="o-input" value={String(edit?.[key] ?? "")} onChange={(e) => setEdit(edit && { ...edit, [key]: e.target.value })} />
    </div>
  );
  return (
    <section className="awai-card" aria-labelledby="set-filter">
      <h2 id="set-filter" className="awai-heading">フィルタ</h2>
      <p className="awai-caption awai-muted">届いたメールを自動で振り分けます。自動の転送はできません（送るときは毎回確認するため）。</p>
      <ul className="o-plain">
        {(filters ?? []).map((f) => (
          <li key={f.filterId} className="o-row-item">
            <span>{describeFilter(f as unknown as Record<string, unknown>, labelNames)}{f.isEnabled ? "" : "（停止中）"}</span>
            <button type="button" className="awai-button awai-button--text" aria-label="このフィルタを編集" onClick={() => setEdit({ ...EMPTY_FILTER, ...Object.fromEntries(Object.entries(f).filter(([k]) => k in EMPTY_FILTER)), filterId: f.filterId, addLabelId: f.addLabelIds?.[0] ?? "" } as FilterEdit)}>編集</button>
            <button type="button" className="awai-button awai-button--text" aria-label="このフィルタを削除" onClick={() => void run(() => remove.applyAction({ objectToDeleteParameter: f.filterId } as never), "フィルタを削除しました。")}>削除</button>
          </li>
        ))}
      </ul>
      <button type="button" className="awai-button awai-button--tonal" onClick={() => setEdit({ ...EMPTY_FILTER })}>＋ フィルタを作る</button>
      {edit && (
        <Dialog
          title={edit.filterId ? "フィルタを編集" : "フィルタを作る"}
          onClose={() => setEdit(null)}
          actions={
            <>
              <button type="button" className="awai-button awai-button--text" onClick={() => setEdit(null)}>やめる</button>
              <button type="button" className="awai-button awai-button--primary" onClick={() => void save()}>保存</button>
            </>
          }
        >
          <div className="awai-stack">
            <h3 className="awai-caption">条件</h3>
            {text("criteriaFrom", "差出人")}
            {text("criteriaTo", "宛先")}
            {text("criteriaSubject", "件名")}
            {text("criteriaHasWords", "含む言葉")}
            {box("criteriaHasAttachment", "添付ファイルがある")}
            <h3 className="awai-caption">すること</h3>
            <div className="awai-field">
              <label htmlFor="f-label">ラベルを付ける</label>
              <select id="f-label" className="o-input" value={edit.addLabelId} onChange={(e) => setEdit({ ...edit, addLabelId: e.target.value })}>
                <option value="">付けない</option>
                {(labels ?? []).map((l) => <option key={l.labelId} value={l.labelId}>{l.name}</option>)}
              </select>
            </div>
            {box("archive", "受信トレイに入れない（アーカイブ）")}
            {box("markRead", "既読にする")}
            {box("star", "スターを付ける")}
            {box("trash", "ゴミ箱に入れる")}
            {box("isEnabled", "このフィルタを使う")}
          </div>
        </Dialog>
      )}
    </section>
  );
}

const CONSENT_STATE: Record<string, string> = { granted: "有効", used: "使用済み", revoked: "取り消し済み" };
const CONSENT_SCOPE: Record<string, string> = { "send-message": "送信", "reply-to-message": "返信", "forward-message": "転送" };

function ConsentSection({ mailboxId }: { mailboxId: string }) {
  const run = useRun();
  const { data: consents } = useOsdkObjects(TransmissionConsent, { where: { mailboxId }, orderBy: { createdAt: "desc" } });
  const revoke = useOsdkAction(revokeTransmissionConsent);
  return (
    <section className="awai-card" aria-labelledby="set-consent">
      <h2 id="set-consent" className="awai-heading">送信の同意</h2>
      <p className="awai-caption awai-muted">メールを送るたびに記録される、あなたの同意です。1 通・その宛先だけに使えます。</p>
      {(consents ?? []).length === 0 ? (
        <p className="awai-muted">まだありません。</p>
      ) : (
        <ul className="o-plain">
          {consents!.map((c) => (
            <li key={c.consentId} className="o-row-item">
              <span>
                {CONSENT_SCOPE[c.actionScope ?? ""] ?? c.actionScope}・{CONSENT_STATE[c.state ?? ""] ?? c.state}
                <span className="awai-caption awai-muted o-block">{fullDate(c.createdAt)}</span>
              </span>
              {c.state === "granted" && (
                <button type="button" className="awai-button awai-button--text" onClick={() => void run(() => revoke.applyAction({ objectToModifyParameter: c.consentId } as never), "同意を取り消しました。")}>取り消す</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
