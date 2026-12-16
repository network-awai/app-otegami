import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Osdk } from "@osdk/client";
import { useOsdkAction, useOsdkClient, useOsdkObject, useOsdkObjects } from "@osdk/react";
import {
  Attachment,
  Draft,
  MailBinding,
  Message,
  Signature,
  addAttachment,
  createDraft,
  createThread,
  deleteDraft,
  forwardMessage,
  grantTransmissionConsent,
  removeAttachment,
  renameAttachment,
  replyToMessage,
  revokeTransmissionConsent,
  sendMessage,
  updateDraft,
} from "@otegami/osdk";
import { back, errorText, go, href, parseAddresses, sizeText, useNotify, useRun, useServices } from "../app/services.tsx";
import { sha256Hex } from "../osdk/contentStore.ts";
import { NO_THREAD_YET, explainFailure, recipientSetDigest } from "../osdk/otegamiRuntime.ts";
import { ConfirmDialog, Dialog } from "./Dialog.tsx";

type MessageObj = Osdk.Instance<Message>;

const prefixed = (prefix: string, subject: string) => (subject.toLowerCase().startsWith(prefix.toLowerCase()) ? subject : `${prefix} ${subject}`);

/** Starts a new, reply or forward draft (create-draft) and opens the compose screen. */
export function useStartCompose(mailboxId: string) {
  const { content, newId } = useServices();
  const create = useOsdkAction(createDraft);
  const { data: signatures } = useOsdkObjects(Signature, { where: { mailboxId, isDefault: true } });
  const { data: mailboxes } = useOsdkObjects(MailBinding, {});
  const run = useRun();
  const me = mailboxes?.find((m) => m.bindingId === mailboxId)?.aliasAddress;
  return useCallback(
    async (opts: { to?: string[]; replyTo?: MessageObj; forward?: MessageObj }) => {
      const draftId = newId("draft");
      const sig = signatures?.[0];
      const sigText = sig ? content.getText(sig.contentCid) : undefined;
      const tail = sigText ? `\n\n-- \n${sigText}` : "";
      let params: Record<string, unknown> = { draftId, mailboxId, ...(sig ? { signatureId: sig.signatureId } : {}) };
      if (opts.replyTo) {
        const m = opts.replyTo;
        const original = content.getText(m.bodyCid) ?? m.snippet ?? "";
        const to = m.direction === "outbound" ? [...(m.toAddresses ?? [])] : [m.senderAddress as string];
        params = {
          ...params,
          threadId: m.threadId,
          replyToMessageId: m.messageId,
          toAddresses: to.filter((a) => a && a !== me),
          subject: prefixed("Re:", String(m.subject ?? "")),
          bodyCid: content.putText(`${tail}\n\n${m.senderAddress} さんのメール:\n${original.split("\n").map((l) => `> ${l}`).join("\n")}`),
        };
      } else if (opts.forward) {
        const m = opts.forward;
        const original = content.getText(m.bodyCid) ?? m.snippet ?? "";
        params = {
          ...params,
          threadId: m.threadId,
          subject: prefixed("Fwd:", String(m.subject ?? "")),
          bodyCid: content.putText(`${tail}\n\n---------- 転送するメール ----------\n差出人: ${m.senderAddress}\n件名: ${m.subject}\n\n${original}`),
        };
      } else {
        params = { ...params, ...(opts.to?.length ? { toAddresses: opts.to } : {}), ...(tail ? { bodyCid: content.putText(tail) } : {}) };
      }
      const ok = await run(() => create.applyAction(params as never));
      if (ok) go(`${href("compose", draftId)}${opts.forward ? `?forward=${encodeURIComponent(opts.forward.messageId)}` : ""}`);
    },
    [content, newId, signatures, mailboxId, create, run, me],
  );
}

interface Fields {
  to: string;
  cc: string;
  subject: string;
  body: string;
  signatureId: string;
}

export function Compose({ mailboxId, draftId, forwardFrom }: { mailboxId: string; draftId: string; forwardFrom?: string }) {
  const { content, newId, now } = useServices();
  const client = useOsdkClient();
  const notify = useNotify();
  const run = useRun();
  const { object: draft, isLoading } = useOsdkObject(Draft, draftId);
  const { object: forwardSource } = useOsdkObject(Message, forwardFrom ?? "-", { enabled: Boolean(forwardFrom) });
  const { data: signatures } = useOsdkObjects(Signature, { where: { mailboxId } });
  const { data: attachments } = useOsdkObjects(Attachment, { where: { draftId } });
  const update = useOsdkAction(updateDraft);
  const discard = useOsdkAction(deleteDraft);
  const newThread = useOsdkAction(createThread);
  const grant = useOsdkAction(grantTransmissionConsent);
  const revoke = useOsdkAction(revokeTransmissionConsent);
  const send = useOsdkAction(sendMessage);
  const reply = useOsdkAction(replyToMessage);
  const forward = useOsdkAction(forwardMessage);
  const attach = useOsdkAction(addAttachment);
  const rename = useOsdkAction(renameAttachment);
  const unattach = useOsdkAction(removeAttachment);

  const [fields, setFields] = useState<Fields | null>(null);
  const [saved, setSaved] = useState<"saved" | "saving" | "dirty">("saved");
  const [consent, setConsent] = useState<string[] | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!draft || fields) return;
    setFields({
      to: (draft.toAddresses ?? []).join(", "),
      cc: (draft.ccAddresses ?? []).join(", "),
      subject: draft.subject ?? "",
      body: content.getText(draft.bodyCid) ?? "",
      signatureId: draft.signatureId ?? "",
    });
  }, [draft, fields, content]);

  const editable = draft?.state === "editing";
  const kind = draft?.replyToMessageId ? "reply" : forwardFrom ? "forward" : "send";

  const save = useCallback(
    async (f: Fields) => {
      setSaved("saving");
      const to = parseAddresses(f.to).ok;
      const cc = parseAddresses(f.cc).ok;
      const params: Record<string, unknown> = {
        objectToModifyParameter: draftId,
        toAddresses: to,
        ccAddresses: cc,
        subject: f.subject,
        bodyCid: content.putText(f.body),
        ...(f.signatureId ? { signatureId: f.signatureId } : {}),
      };
      try {
        await update.applyAction(params as never);
        setSaved("saved");
        return true;
      } catch (err) {
        setSaved("dirty");
        notify(errorText(err), "error");
        return false;
      }
    },
    [draftId, content, update, notify],
  );

  // Draft autosave: 0.8 s after the last change.
  useEffect(() => {
    if (!fields || saved !== "dirty" || !editable) return;
    const t = setTimeout(() => void save(fields), 800);
    return () => clearTimeout(t);
  }, [fields, saved, save, editable]);

  const change = (patch: Partial<Fields>) => {
    setFields((f) => (f ? { ...f, ...patch } : f));
    setSaved("dirty");
  };

  const recipients = useMemo(() => {
    if (!fields) return [];
    return [...parseAddresses(fields.to).ok, ...parseAddresses(fields.cc).ok];
  }, [fields]);

  if (!draft || !fields) return isLoading ? <p className="o-center awai-muted">読み込み中…</p> : <p className="o-center">下書きが見つかりません。</p>;
  if (!editable) {
    return (
      <main className="awai-container">
        <p>この下書きはもう送信済みです。</p>
        <a className="awai-button awai-button--text" href={href("inbox")}>受信トレイへ</a>
      </main>
    );
  }

  const sendAction = kind === "reply" ? reply : kind === "forward" ? forward : send;
  const actionScope = kind === "reply" ? "reply-to-message" : kind === "forward" ? "forward-message" : "send-message";
  const sendParams = (messageId: string, consentId?: string) => ({
    messageId,
    draftId,
    ...(consentId ? { consentId } : {}),
    ...(kind === "forward" && forwardFrom ? { forwardedFromMessageId: forwardFrom } : {}),
  });

  /** VALIDATE_ONLY first: everything except the missing consent (and a new conversation) must already pass. */
  const prepareSend = async () => {
    const bad = [...parseAddresses(fields.to).bad, ...parseAddresses(fields.cc).bad];
    if (bad.length) return setProblems([`メールアドレスの形が正しくありません: ${bad.join("、")}`]);
    // A new message gets its conversation right before sending, so the runtime cannot check these yet.
    const early = [
      ...(parseAddresses(fields.to).ok.length === 0 ? [explainFailure("NO_RECIPIENTS")] : []),
      ...(fields.subject.trim() === "" ? [explainFailure("MISSING_SUBJECT")] : []),
    ];
    if (!draft.threadId && early.length) return setProblems(early);
    if (!(await save(fields))) return;
    const r = await sendAction.validateAction(sendParams(newId("msg")) as never);
    const ignorable = new Set([explainFailure("CONSENT_REQUIRED"), explainFailure("DRAFT_HAS_NO_THREAD"), NO_THREAD_YET]);
    const left = (r?.submissionCriteria ?? []).map((c) => c.configuredFailureMessage ?? "").filter((m) => m && !ignorable.has(m));
    setProblems(left);
    if (left.length === 0) setConsent(recipients);
  };

  /** KOTOBA-164: explicit single-use consent for exactly these recipients, then the send action. */
  const confirmSend = async () => {
    setSending(true);
    const consentId = newId("consent");
    try {
      if (!draft.threadId) {
        const threadId = newId("thread");
        await newThread.applyAction({ threadId, mailboxId, subject: fields.subject } as never);
        await update.applyAction({ objectToModifyParameter: draftId, threadId } as never);
      }
      const expiresAt = new Date(now().getTime() + 5 * 60_000).toISOString();
      await grant.applyAction({ consentId, mailboxId, actionScope, recipientSetSha256: recipientSetDigest(recipients), expiresAt } as never);
      const messageId = newId("msg");
      try {
        await sendAction.applyAction(sendParams(messageId, consentId) as never);
      } catch (err) {
        await revoke.applyAction({ objectToModifyParameter: consentId } as never).catch(() => {});
        throw err;
      }
      const sent = await client(Message).fetchOne(messageId);
      setConsent(null);
      notify("送信待ちにしました。外部への送信がオンになると送られます。");
      go(href("thread", String(sent.threadId)), true);
    } catch (err) {
      notify(errorText(err), "error");
      setConsent(null);
    } finally {
      setSending(false);
    }
  };

  const onFiles = async (files: FileList | null) => {
    for (const file of Array.from(files ?? [])) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const sha256 = sha256Hex(bytes);
      await run(
        () =>
          attach.applyAction({
            attachmentId: newId("att"),
            draftId,
            // The bytes belong in hozon; the attachment references the hozon.File by content hash.
            fileId: `file-${sha256.slice(0, 32)}`,
            filename: file.name.replace(/[\\/]/g, "_"),
            mimeType: /^[a-z]+\/[a-z0-9.+-]+$/.test(file.type) ? file.type : "application/octet-stream",
            sizeBytes: bytes.length,
            sha256,
          } as never),
        `${file.name} を添付しました。`,
      );
    }
    if (fileInput.current) fileInput.current.value = "";
  };

  const chooseSignature = (signatureId: string) => {
    const sig = signatures?.find((s) => s.signatureId === signatureId);
    const text = sig ? content.getText(sig.contentCid) : undefined;
    change({ signatureId, body: text && !fields.body.includes(text) ? `${fields.body}\n\n-- \n${text}` : fields.body });
  };

  const title = kind === "reply" ? "返信" : kind === "forward" ? "転送" : "新しいメール";
  return (
    <div className="o-shell">
      <header className="o-appbar">
        <button type="button" className="o-icon-button" aria-label="閉じる（下書きは保存されます）" onClick={() => void save(fields).then(() => back(href("drafts")))}>
          <span aria-hidden="true">←</span>
        </button>
        <h1 className="o-appbar-title">{title}</h1>
        <span className="awai-caption awai-muted" role="status" aria-live="polite">
          {saved === "saving" ? "保存中…" : saved === "saved" ? "下書き保存済み" : ""}
        </span>
        <button type="button" className="o-icon-button" aria-label="下書きを破棄" onClick={() => setConfirmDiscard(true)}>
          <span aria-hidden="true">🗑</span>
        </button>
      </header>
      <main className="o-main o-compose">
        <form
          className="awai-stack"
          onSubmit={(e) => {
            e.preventDefault();
            void prepareSend();
          }}
        >
          <div className="awai-field">
            <label htmlFor="c-to">宛先</label>
            <input id="c-to" className="o-input" type="text" inputMode="email" autoComplete="email" value={fields.to} onChange={(e) => change({ to: e.target.value })} placeholder="name@example.com（複数は , で区切る）" />
          </div>
          <div className="awai-field">
            <label htmlFor="c-cc">Cc</label>
            <input id="c-cc" className="o-input" type="text" inputMode="email" value={fields.cc} onChange={(e) => change({ cc: e.target.value })} />
          </div>
          <div className="awai-field">
            <label htmlFor="c-subject">件名</label>
            <input id="c-subject" className="o-input" type="text" value={fields.subject} onChange={(e) => change({ subject: e.target.value })} />
          </div>
          {kind === "forward" && forwardSource && <p className="awai-caption awai-muted">転送するメール: {forwardSource.subject}</p>}
          <div className="awai-field">
            <label htmlFor="c-body">本文</label>
            <textarea id="c-body" className="o-input o-textarea" rows={10} value={fields.body} onChange={(e) => change({ body: e.target.value })} />
          </div>
          {(signatures ?? []).length > 0 && (
            <div className="awai-field">
              <label htmlFor="c-sig">署名</label>
              <select id="c-sig" className="o-input" value={fields.signatureId} onChange={(e) => chooseSignature(e.target.value)}>
                <option value="">署名なし</option>
                {signatures!.map((s) => (
                  <option key={s.signatureId} value={s.signatureId}>{s.name}</option>
                ))}
              </select>
            </div>
          )}
          <section aria-labelledby="c-att">
            <h2 id="c-att" className="awai-caption">添付ファイル</h2>
            <ul className="o-attachments">
              {(attachments ?? []).map((a) => (
                <li key={a.attachmentId} className="o-attachment">
                  <span aria-hidden="true">📎</span>
                  <span>{a.filename}</span>
                  <span className="awai-caption awai-muted">{sizeText(a.sizeBytes)}</span>
                  <button type="button" className="awai-button awai-button--text" onClick={() => setRenaming({ id: a.attachmentId, name: a.filename ?? "" })} aria-label={`${a.filename} の名前を変える`}>名前を変える</button>
                  <button type="button" className="awai-button awai-button--text" onClick={() => void run(() => unattach.applyAction({ objectToDeleteParameter: a.attachmentId } as never), "添付を外しました。")} aria-label={`${a.filename} を外す`}>外す</button>
                </li>
              ))}
            </ul>
            <label className="awai-button awai-button--tonal o-file">
              ファイルを添付
              <input ref={fileInput} type="file" multiple className="awai-sr-only" onChange={(e) => void onFiles(e.target.files)} />
            </label>
          </section>
          {problems.length > 0 && (
            <ul className="awai-error" role="alert">
              {problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          )}
          <button type="submit" className="awai-button awai-button--primary" disabled={sending}>
            送る
          </button>
        </form>
      </main>
      {consent && <ConsentDialog recipients={consent} subject={fields.subject} busy={sending} onCancel={() => setConsent(null)} onConfirm={() => void confirmSend()} />}
      {confirmDiscard && (
        <ConfirmDialog
          title="下書きを破棄しますか？"
          message="この下書きと添付の記録を消します。"
          confirmLabel="破棄する"
          destructive
          onCancel={() => setConfirmDiscard(false)}
          onConfirm={() => void run(() => discard.applyAction({ objectToDeleteParameter: draftId } as never), "下書きを破棄しました。").then((ok) => ok && back(href("inbox")))}
        />
      )}
      {renaming && (
        <Dialog
          title="ファイル名を変える"
          onClose={() => setRenaming(null)}
          actions={
            <>
              <button type="button" className="awai-button awai-button--text" onClick={() => setRenaming(null)}>やめる</button>
              <button type="button" className="awai-button awai-button--primary" onClick={() => void run(() => rename.applyAction({ objectToModifyParameter: renaming.id, filename: renaming.name } as never), "名前を変えました。").then((ok) => ok && setRenaming(null))}>決定</button>
            </>
          }
        >
          <div className="awai-field">
            <label htmlFor="r-name">ファイル名</label>
            <input id="r-name" className="o-input" value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} />
          </div>
        </Dialog>
      )}
    </div>
  );
}

/** KOTOBA-164 consent step: shows exactly who receives the message before anything leaves the app. */
export function ConsentDialog(props: { recipients: string[]; subject: string; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Dialog
      title="このメールを送りますか？"
      onClose={props.onCancel}
      actions={
        <>
          <button type="button" className="awai-button awai-button--text" onClick={props.onCancel}>やめる</button>
          <button type="button" className="awai-button awai-button--primary" aria-busy={props.busy || undefined} disabled={props.busy} onClick={props.onConfirm}>
            同意して送る
          </button>
        </>
      }
    >
      <p>次の宛先に、件名「{props.subject}」のメールを送ります。送ったメールは取り消せません。</p>
      <ul className="o-recipients" aria-label="送る相手">
        {props.recipients.map((r) => <li key={r}>{r}</li>)}
      </ul>
      <p className="awai-caption awai-muted">この同意はこのメール 1 通・この宛先だけに使われ、5 分で切れます。いまこの端末は外部への送信がオフなので、メールは「送信待ち」として保存されます。</p>
    </Dialog>
  );
}
