import { useState } from "react";
import { useOsdkObjects } from "@osdk/react";
import { ActionButton, Dialog, SkeletonBar } from "@osdk/react-components/primitives";
import { Button, Card, Container, Field, Heading, Navigation, SearchField, Stack } from "@awai/ui/react";
import { MailDraft, MailThread, createMailDraft, deleteMailDraft, updateMailDraft } from "@otegami/osdk";
import { useAction, useAwai, newId, nowIso } from "./awai-osdk/osdk.js";
import { STORED_DATA_UNREADABLE } from "./osdk/generatedEngine.js";

export type ScreenState = "loading" | "empty" | "denied" | "error" | "stale" | "unknown";
export interface OtegamiScreenProps { forcedState?: ScreenState }

const STATE_COPY: Record<ScreenState, { title: string; detail: string }> = {
  loading: { title: "メールを読み込んでいます。", detail: "読み込みが終わるまで、件数や本文は表示しません。" },
  empty: { title: "メールはまだありません。", detail: "下書きを書くと、ここに表示されます。" },
  denied: { title: "メールを表示できません。", detail: "この端末では、メールを見る許可がありません。" },
  error: { title: "メールを読み込めませんでした。", detail: "再読み込みしてください。" },
  stale: { title: "メールが古い可能性があります。", detail: "読み込み済みの内容は残していますが、最新とは確認できません。" },
  unknown: { title: "メールの状態を確認できません。", detail: "値が未確認のため、件数や内容を表示しません。" },
};
const stateFromError = (error: unknown): ScreenState => {
  const status = (error as { status?: number; code?: string } | null)?.status;
  const code = (error as { code?: string } | null)?.code;
  if (status === 401 || status === 403 || code === "PERMISSION_DENIED" || code === "DENIED") return "denied";
  if (status === 503 || status === 504 || code === "STALE") return "stale";
  if (status === 502 || code === "UNKNOWN") return "unknown";
  return "error";
};
const actionParams = (params: Record<string, unknown>) => ({
  ...params,
  egressPermitted: false,
  executionMode: "VALIDATE_AND_EXECUTE",
  validationDigest: "governed",
  governanceStatus: "recorded",
});

export function OtegamiScreen({ forcedState }: OtegamiScreenProps) {
  if (forcedState) return <StateView state={forcedState} />;
  return <Workspace />;
}
function StateView({ state }: { state: ScreenState }) {
  const copy = STATE_COPY[state];
  return (
    <div data-state={state}><Container className="otegami-shell awai-native-host">
      <Stack>
        <Heading level={1}>おてがみ</Heading>
        <Card>
          <Heading level={2}>{copy.title}</Heading>
          <p>{copy.detail}</p>
          {state === "loading" ? <SkeletonBar width="72%" height={16} /> : null}
          {state === "error" ? <Button onClick={() => window.location.reload()}>再読み込み</Button> : null}
        </Card>
      </Stack>
    </Container></div>
  );
}
type Draft = { draftId: string; recipientAddress?: string; bodyPreview?: string };
const NOT_SENT = "下書きはこの端末に保存します。メールは送信しません。";

function Workspace() {
  const { engine } = useAwai();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Draft | "new" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const threads = useOsdkObjects(MailThread, { pageSize: 200, orderBy: { lastActivityAt: "desc" } });
  const drafts = useOsdkObjects(MailDraft, { pageSize: 200, orderBy: { updatedAt: "desc" } });
  const error = threads.error ?? drafts.error;
  const state: ScreenState | "ready" = engine.journalUnreadable ? "error" : threads.isLoading || drafts.isLoading ? "loading" : error ? stateFromError(error) : (threads.data?.length ?? 0) === 0 && (drafts.data?.length ?? 0) === 0 ? "empty" : "ready";
  const found = (...texts: unknown[]) => texts.some((text) => String(text ?? "").toLowerCase().includes(query.trim().toLowerCase()));
  const rows = (threads.data ?? []).filter((thread) => found(thread.subject));
  const draftRows = (drafts.data ?? []).filter((draft) => found(draft.recipientAddress, draft.bodyPreview));
  const selected = rows.find((thread) => thread.threadId === selectedId) ?? rows[0];
  const create = useAction(createMailDraft);
  const update = useAction(updateMailDraft);
  const remove = useAction(deleteMailDraft);
  const saving = create.isPending || update.isPending || remove.isPending;
  function open(draft: Draft | "new") {
    setProblem(null);
    setEditing(draft);
  }
  function finish(ok: boolean, message: string) {
    if (ok) setEditing(null);
    else setProblem(engine.journalUnreadable ? STORED_DATA_UNREADABLE : `${message}もう一度お試しください。`);
  }
  async function save(recipientAddress: string, bodyPreview: string) {
    if (!editing) return;
    setProblem(null);
    const text = { recipientAddress, bodyPreview, updatedAt: nowIso() };
    finish(editing === "new"
      ? await create.run(actionParams({ ...text, draftId: newId("draft"), hasAttachment: false, threadId: null, createdAt: text.updatedAt }), "下書きを保存しました。")
      : await update.run(actionParams({ ...text, objectToModifyParameter: editing.draftId }), "下書きを保存しました。"), "保存できませんでした。");
  }
  async function removeDraft(draftId: string) {
    setProblem(null);
    finish(await remove.run({ objectToDeleteParameter: draftId }, "下書きを削除しました。"), "削除できませんでした。");
  }
  const refresh = () => {
    void threads.refetch();
    void drafts.refetch();
  };
  return (
    <div data-state={state}><Container className="otegami-shell awai-native-host">
      <Stack>
        <Heading level={1}>おてがみ</Heading>
        {state === "loading" ? <><p>{STATE_COPY.loading.title}</p><SkeletonBar width="100%" height={20} /></> : null}
        {state === "empty" ? <Card><Heading level={2}>{STATE_COPY.empty.title}</Heading><p>{STATE_COPY.empty.detail}</p></Card> : null}
        {state === "denied" || state === "stale" || state === "unknown" || (state === "error" && !engine.journalUnreadable) ? <Card><Heading level={2}>{STATE_COPY[state].title}</Heading><p>{STATE_COPY[state].detail}</p><Button onClick={refresh}>再読み込み</Button></Card> : null}
        <SearchField id="otegami-search" label="メールと下書きを検索" value={query} onInput={(event) => setQuery((event.target as HTMLInputElement).value)} />
        <div className="otegami-toolbar"><ActionButton variant="primary" onClick={() => open("new")} disabled={saving}>下書きを書く</ActionButton><Button variant="text" onClick={refresh}>再読み込み</Button></div>
        {state === "ready" ? <>
          <Card className="otegami-drafts"><Heading level={2}>下書き</Heading>{draftRows.length ? <ul className="otegami-thread-list">{draftRows.map((draft) => <li key={draft.draftId}><button type="button" className="otegami-thread-row" onClick={() => open({ draftId: draft.draftId, recipientAddress: draft.recipientAddress, bodyPreview: draft.bodyPreview })}><strong>{draft.recipientAddress || "宛先なし"}</strong><span className="otegami-draft-body">{draft.bodyPreview || "本文なし"}</span></button></li>)}</ul> : <p>{drafts.data?.length ? "見つかりませんでした。" : "下書きはありません。"}</p>}</Card>
          {threads.data?.length ? <div className="otegami-layout">
            <Card className="otegami-list"><Heading level={2}>受信トレイ</Heading><ul className="otegami-thread-list">{rows.map((thread) => <li key={thread.threadId}><button type="button" className="otegami-thread-row" aria-current={thread.threadId === selected?.threadId ? "page" : undefined} onClick={() => setSelectedId(thread.threadId)}><strong>{String(thread.subject ?? "件名なし")}</strong>{thread.status === "archived" ? <span>アーカイブ済み</span> : null}</button></li>)}</ul></Card>
            <Card className="otegami-detail"><Heading level={2}>メールの詳細</Heading>{selected ? <><p>{String(selected.subject ?? "件名なし")}</p><p>{String(selected.messageCount ?? 0)} 件のメッセージ</p>{selected.status === "archived" ? <p>アーカイブ済み</p> : null}</> : <p>一覧からメールを選んでください。</p>}</Card>
          </div> : null}
        </> : null}
        <p>このアプリでは、まだメールの送受信はできません。</p>
      </Stack>
      <Dialog isOpen={editing !== null} onOpenChange={(isOpen) => { if (!isOpen) setEditing(null); }} title={editing === "new" ? "新しい下書き" : "下書きを編集"} footer={<Button onClick={() => setEditing(null)}>閉じる</Button>}>
        {editing ? <DraftForm key={editing === "new" ? "new" : editing.draftId} draft={editing === "new" ? undefined : editing} busy={saving} problem={problem} onSave={(to, body) => void save(to, body)} onDelete={(id) => void removeDraft(id)} /> : null}
      </Dialog>
      <Navigation label="おてがみの画面" current="home" items={[{ id: "home", label: "おてがみ", href: "#home" }]} />
    </Container></div>
  );
}
function DraftForm({ draft, busy, problem, onSave, onDelete }: { draft?: Draft; busy: boolean; problem: string | null; onSave: (to: string, body: string) => void; onDelete: (draftId: string) => void }) {
  const [to, setTo] = useState(draft?.recipientAddress ?? "");
  const [body, setBody] = useState(draft?.bodyPreview ?? "");
  const [confirming, setConfirming] = useState(false);
  return (
    <Stack>
      <p>{NOT_SENT}</p>
      <Field id="otegami-to" label="宛先メールアドレス"><input id="otegami-to" type="email" value={to} onChange={(event) => setTo(event.target.value)} /></Field>
      <Field id="otegami-body" label="本文"><textarea id="otegami-body" rows={8} value={body} onChange={(event) => setBody(event.target.value)} /></Field>
      {problem ? <p role="alert">{problem}</p> : null}
      {draft && confirming
        ? <><p>この下書きを削除しますか？元に戻せません。</p><div className="otegami-actions"><Button variant="tonal" onClick={() => setConfirming(false)}>やめる</Button><ActionButton variant="primary" onClick={() => onDelete(draft.draftId)} disabled={busy}>削除する</ActionButton></div></>
        : <div className="otegami-actions">{draft ? <Button variant="text" onClick={() => setConfirming(true)}>削除</Button> : null}<ActionButton variant="primary" onClick={() => onSave(to, body)} disabled={busy || (!to.trim() && !body.trim())}>下書きを保存</ActionButton></div>}
    </Stack>
  );
}
