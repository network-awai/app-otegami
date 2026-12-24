import { useMemo, useState } from "react";
import { useOsdkObjects } from "@osdk/react";
import { ActionButton, Dialog, SkeletonBar } from "@osdk/react-components/primitives";
import { Button, Card, Container, Field, Heading, Navigation, SearchField, Stack, Status } from "@awai/ui/react";
import { MailDraft, MailThread, createMailDraft } from "@otegami/osdk";
import { sendThroughCanonicalConsent } from "./consent.js";
import { useAction, useAwai, newId, nowIso } from "./awai-osdk/osdk.js";

export type ScreenState = "loading" | "empty" | "denied" | "error" | "stale" | "unknown";
export interface OtegamiScreenProps { forcedState?: ScreenState }

const STATE_COPY: Record<ScreenState, { title: string; detail: string }> = {
  loading: { title: "メールを読み込んでいます。", detail: "読み込みが終わるまで、件数や本文は表示しません。" },
  empty: { title: "メールはまだありません。", detail: "新しいメールを書くと、ここに表示されます。" },
  denied: { title: "メールを表示できません。", detail: "この端末では、メールを見る許可がありません。" },
  error: { title: "メールを読み込めませんでした。", detail: "通信をやり直してください。" },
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
    <Container className="otegami-shell awai-native-host" data-state={state}>
      <Stack>
        <Heading level={1}>おてがみ</Heading>
        <Status>{state}</Status>
        <Card>
          <Heading level={2}>{copy.title}</Heading>
          <p>{copy.detail}</p>
          {state === "loading" ? <SkeletonBar width="72%" height={16} /> : null}
          {state === "error" ? <Button onClick={() => window.location.reload()}>再読み込み</Button> : null}
        </Card>
      </Stack>
    </Container>
  );
}
function Workspace() {
  const { me } = useAwai();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [failed, setFailed] = useState(false);
  const threads = useOsdkObjects(MailThread, { pageSize: 200, orderBy: { lastActivityAt: "desc" } });
  const drafts = useOsdkObjects(MailDraft, { pageSize: 200, orderBy: { updatedAt: "desc" } });
  const state: ScreenState | "ready" = threads.isLoading ? "loading" : threads.error ? stateFromError(threads.error) : threads.data && threads.data.length === 0 && (drafts.data?.length ?? 0) === 0 ? "empty" : "ready";
  const rows = useMemo(() => (threads.data ?? []).filter((thread) => !query.trim() || String(thread.subject ?? "").toLowerCase().includes(query.trim().toLowerCase())), [threads.data, query]);
  const selected = rows.find((thread) => thread.threadId === selectedId) ?? rows[0];
  const createDraft = useAction(createMailDraft);
  function openDialog() {
    setFailed(false);
    setComposing(true);
  }
  async function saveDraft(recipientAddress: string, bodyPreview: string) {
    setFailed(false);
    const saved = await createDraft.run(actionParams({ draftId: newId("draft"), recipientAddress, bodyPreview, hasAttachment: false, threadId: null, createdAt: nowIso(), updatedAt: nowIso() }), "下書きを保存しました。");
    if (!saved) return setFailed(true);
    setComposing(false);
  }
  async function sendMail(recipientAddress: string, bodyPreview: string) {
    await sendThroughCanonicalConsent(recipientAddress, bodyPreview, async () => {
      await saveDraft(recipientAddress, bodyPreview);
    });
  }
  return (
    <Container className="otegami-shell awai-native-host" data-state={state}>
      <Stack>
        <Heading level={1}>おてがみ</Heading>
        <Status>{state}</Status>
        {state === "loading" ? <SkeletonBar width="100%" height={20} /> : null}
        {state === "empty" ? <Card><Heading level={2}>{STATE_COPY.empty.title}</Heading><p>{STATE_COPY.empty.detail}</p><ActionButton variant="primary" onClick={openDialog}>新しいメール</ActionButton></Card> : null}
        {state === "stale" || state === "unknown" ? <Card><p>{STATE_COPY[state].detail}</p><Button onClick={() => void threads.refetch()}>再読み込み</Button></Card> : null}
        <SearchField id="otegami-search" label="メールを検索" value={query} onInput={(event) => setQuery((event.target as HTMLInputElement).value)} />
        <div className="otegami-toolbar"><ActionButton variant="primary" onClick={openDialog} disabled={createDraft.isPending}>新しいメール</ActionButton><Button variant="text" onClick={() => void threads.refetch()}>再読み込み</Button></div>
        <div className="otegami-layout">
          <Card className="otegami-list"><Heading level={2}>受信トレイ</Heading><ul className="otegami-thread-list">{rows.map((thread) => <li key={thread.threadId}><button type="button" className="otegami-thread-row" aria-current={thread.threadId === selected?.threadId ? "page" : undefined} onClick={() => setSelectedId(thread.threadId)}><strong>{String(thread.subject ?? "件名なし")}</strong><span>{String(thread.status ?? "active")}</span></button></li>)}</ul></Card>
          <Card className="otegami-detail"><Heading level={2}>メールの詳細</Heading>{selected ? <><p>{String(selected.subject ?? "件名なし")}</p><p>{String(selected.messageCount ?? 0)} 件のメッセージ</p><p>状態: {String(selected.status ?? "unknown")}</p></> : <p>一覧からメールを選んでください。</p>}</Card>
        </div>
      </Stack>
      <Dialog isOpen={composing} onOpenChange={setComposing} title="新しいメール" footer={<Button onClick={() => setComposing(false)}>閉じる</Button>}><ComposeDraft failed={failed} onSave={(to, body) => void saveDraft(to, body)} onSend={(to, body) => void sendMail(to, body)} /></Dialog>
      <Navigation label="おてがみの画面" current="inbox" items={[{ id: "inbox", label: "受信トレイ", href: "#inbox" }]} />
    </Container>
  );
}
function ComposeDraft({ failed, onSave, onSend }: { failed: boolean; onSave: (to: string, body: string) => void; onSend: (to: string, body: string) => void }) {
  const [to, setTo] = useState(""); const [body, setBody] = useState("");
  return <Stack><Field id="otegami-to" label="宛先メールアドレス"><input id="otegami-to" type="email" value={to} onChange={(event) => setTo(event.target.value)} /></Field><Field id="otegami-body" label="本文"><textarea id="otegami-body" rows={8} value={body} onChange={(event) => setBody(event.target.value)} /></Field>{failed ? <p role="alert">保存できませんでした。もう一度お試しください。</p> : null}<div className="otegami-actions"><Button variant="tonal" onClick={() => onSave(to, body)}>下書きを保存</Button><ActionButton variant="primary" onClick={() => onSend(to, body)}>送る</ActionButton></div></Stack>;
}

