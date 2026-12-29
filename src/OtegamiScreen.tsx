import { useRef, useState } from "react";
import { useOsdkObjects } from "@osdk/react";
import { ActionButton, Dialog, SkeletonBar } from "@osdk/react-components/primitives";
import { Button, Card, Container, Field, Heading, Navigation, SearchField, Stack } from "@awai/ui/react";
import { MailDraft, MailThread, createMailDraft, deleteMailDraft, updateMailDraft } from "@otegami/osdk";
import { useAction, useAwai, newId, nowIso } from "./awai-osdk/osdk.js";
import { STORED_DATA_UNREADABLE } from "./osdk/generatedEngine.js";
import { ClientKeystore, type UnlockedKeyInfo } from "./mail/crypto.ts";
import { createDemoMailbox } from "./mail/demoFixtures.ts";
import {
  getOutboundProviderStatus,
  sendOutboundMail,
  type OutboundConfig,
} from "./mail/outbound.ts";
import {
  DEFAULT_RELAY_BASE_URL,
  probeRelayHealth,
  syncRelayInbox,
  type DecryptedMailView,
  type RelayHealthProbeResult,
  type RelaySyncCursor,
} from "./mail/relayClient.ts";
import {
  TRIAGE_LABELS_JA,
  createManimaniHandoffMarker,
  type ManimaniHandoffMarker,
  type TriageCategory,
} from "./mail/triage.ts";
import { DecryptedMessageDetail } from "./components/DecryptedMessageDetail.tsx";
import { MailConnectionBar } from "./components/MailConnectionBar.tsx";
import { MailboxConnectDialog } from "./components/MailboxConnectDialog.tsx";

export type ScreenState = "loading" | "empty" | "denied" | "error" | "stale" | "unknown";
export interface OtegamiScreenProps {
  forcedState?: ScreenState;
  fetchImpl?: typeof fetch;
  allowLoopbackForTest?: boolean;
}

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

export function OtegamiScreen({ forcedState, fetchImpl, allowLoopbackForTest }: OtegamiScreenProps) {
  if (forcedState) return <StateView state={forcedState} />;
  return <Workspace fetchImpl={fetchImpl} allowLoopbackForTest={allowLoopbackForTest} />;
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
const TRIAGE_CATEGORIES: readonly TriageCategory[] = [
  "action-required",
  "ticket-travel",
  "finance",
  "unread-external",
];

function Workspace({ fetchImpl, allowLoopbackForTest }: { fetchImpl?: typeof fetch; allowLoopbackForTest?: boolean }) {
  const { engine } = useAwai();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Draft | "new" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // Zero-access relay, keystore, outbound, demo, and Manimani triage state (strictly in memory).
  const keystoreRef = useRef<ClientKeystore>(new ClientKeystore());
  const cursorRef = useRef<RelaySyncCursor>({ nextCursor: null, seenIds: [], lastSyncedAt: null });
  const [connectOpen, setConnectOpen] = useState(false);
  const [relayBaseUrl, setRelayBaseUrl] = useState(DEFAULT_RELAY_BASE_URL);
  const [inboxId, setInboxId] = useState("");
  const [bearerKey, setBearerKey] = useState("");
  const [health, setHealth] = useState<RelayHealthProbeResult | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [keyInfo, setKeyInfo] = useState<UnlockedKeyInfo | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncDetail, setLastSyncDetail] = useState<string | null>(null);
  const [outboundConfig, setOutboundConfig] = useState<OutboundConfig>({ provider: "none" });
  const [mailboxMode, setMailboxMode] = useState<"none" | "demo" | "live">("none");
  const [demoMessages, setDemoMessages] = useState<readonly DecryptedMailView[]>([]);
  const [demoRecipientPub, setDemoRecipientPub] = useState<string | undefined>(undefined);
  const [liveMessages, setLiveMessages] = useState<readonly DecryptedMailView[]>([]);
  const [selectedMailId, setSelectedMailId] = useState<string | null>(null);
  const [triageFilter, setTriageFilter] = useState<TriageCategory | "all">("all");
  const [manimaniMarkers, setManimaniMarkers] = useState<Record<string, ManimaniHandoffMarker>>({});

  const threads = useOsdkObjects(MailThread, { pageSize: 200, orderBy: { lastActivityAt: "desc" } });
  const drafts = useOsdkObjects(MailDraft, { pageSize: 200, orderBy: { updatedAt: "desc" } });
  const error = threads.error ?? drafts.error;

  const displayedMessages = mailboxMode === "live" ? liveMessages : mailboxMode === "demo" ? demoMessages : [];
  const hasAnyContent =
    (threads.data?.length ?? 0) > 0 ||
    (drafts.data?.length ?? 0) > 0 ||
    displayedMessages.length > 0;
  const state: ScreenState | "ready" = engine.journalUnreadable
    ? "error"
    : threads.isLoading || drafts.isLoading
      ? "loading"
      : error
        ? stateFromError(error)
        : !hasAnyContent
          ? "empty"
          : "ready";

  const trimmedQuery = query.trim().toLowerCase();
  const found = (...texts: unknown[]) =>
    texts.some((text) => String(text ?? "").toLowerCase().includes(trimmedQuery));
  const rows = (threads.data ?? []).filter((thread) => found(thread.subject));
  const draftRows = (drafts.data ?? []).filter((draft) => found(draft.recipientAddress, draft.bodyPreview));
  const selected = rows.find((thread) => thread.threadId === selectedId) ?? rows[0];

  const filteredMessages = displayedMessages.filter((msg) => {
    const matchesQuery = !trimmedQuery || found(msg.subject, msg.from, msg.text);
    const matchesTriage = triageFilter === "all" || msg.triage.categories.includes(triageFilter);
    return matchesQuery && matchesTriage;
  });
  const selectedMail =
    filteredMessages.find((msg) => msg.id === selectedMailId) ?? filteredMessages[0];

  const outboundStatus = getOutboundProviderStatus(
    outboundConfig.provider === "awai-relay-encrypted"
      ? { ...outboundConfig, relayBaseUrl, inboxId, bearerKey }
      : outboundConfig,
    { allowLoopbackForTest },
  );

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

  async function handleCheckHealth() {
    setCheckingHealth(true);
    try {
      const result = await probeRelayHealth(relayBaseUrl, { fetchImpl, allowLoopbackForTest });
      setHealth(result);
    } finally {
      setCheckingHealth(false);
    }
  }

  async function handleUnlockKey(secretInput: string): Promise<{ ok: boolean; detail: string }> {
    try {
      const info = await keystoreRef.current.unlock(secretInput, "manual");
      setKeyInfo(info);
      setLastSyncDetail(`X25519 鍵を解除しました (${info.shortFingerprint})。`);
      return { ok: true, detail: `鍵を解除しました (${info.shortFingerprint})。` };
    } catch (err) {
      return {
        ok: false,
        detail: err instanceof Error ? `鍵の読み込みに失敗しました: ${err.message}` : "鍵の読み込みに失敗しました。",
      };
    }
  }

  function handleLockKey() {
    keystoreRef.current.lock();
    setKeyInfo(null);
    setLiveMessages([]);
    if (mailboxMode === "live") setMailboxMode("none");
    setLastSyncDetail("鍵をロックし、ライブ復号データをメモリから破棄しました。");
  }

  async function handleSync() {
    setSyncing(true);
    try {
      const result = await syncRelayInbox(
        { baseUrl: relayBaseUrl, inboxId, bearerKey },
        keystoreRef.current,
        cursorRef.current,
        { fetchImpl, allowLoopbackForTest },
      );
      setLastSyncDetail(result.detail);
      if (result.ok) {
        cursorRef.current = result.cursor;
        if (result.messages.length > 0) {
          setLiveMessages((prev) => {
            const byId = new Map(prev.map((m) => [m.id, m]));
            for (const m of result.messages) byId.set(m.id, m);
            return [...byId.values()].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
          });
          setMailboxMode("live");
          setSelectedMailId(result.messages[0]!.id);
          setConnectOpen(false);
        }
      }
    } finally {
      setSyncing(false);
    }
  }

  async function handleToggleDemo() {
    if (mailboxMode === "demo") {
      setMailboxMode(liveMessages.length > 0 ? "live" : "none");
      setSelectedMailId(liveMessages[0]?.id ?? null);
      return;
    }
    const fixture = await createDemoMailbox();
    setDemoMessages(fixture.messages);
    setDemoRecipientPub(fixture.demoRecipientPubB64url);
    setMailboxMode("demo");
    setSelectedMailId(fixture.messages[0]?.id ?? null);
    setTriageFilter("all");
  }

  function handleToggleManimani(msg: DecryptedMailView) {
    setManimaniMarkers((prev) => {
      const current = prev[msg.id];
      const markNow = current?.handoffState !== "queued-for-manimani";
      return {
        ...prev,
        [msg.id]: createManimaniHandoffMarker(msg, msg.triage, markNow),
      };
    });
  }

  async function handleDispatchOutbound(input: {
    draftId: string;
    to: string;
    subject: string;
    body: string;
    recipientPubB64url?: string;
    confirmed: boolean;
  }): Promise<{ ok: boolean; detail: string }> {
    const effectiveConfig: OutboundConfig =
      outboundConfig.provider === "awai-relay-encrypted"
        ? { ...outboundConfig, relayBaseUrl, inboxId, bearerKey }
        : outboundConfig;
    const result = await sendOutboundMail(
      effectiveConfig,
      {
        draftId: input.draftId,
        to: input.to.split(",").map((v) => v.trim()).filter(Boolean),
        subject: input.subject || "(件名なし)",
        text: input.body,
        recipientPubB64url: input.recipientPubB64url,
        consentGranted: input.confirmed,
      },
      { fetchImpl, allowLoopbackForTest },
    );
    if (result.ok) {
      return { ok: true, detail: `受理されました (${result.messageId})。` };
    }
    return { ok: false, detail: result.detail };
  }

  return (
    <div data-state={state}><Container className="otegami-shell awai-native-host">
      <Stack>
        <Heading level={1}>おてがみ</Heading>
        <MailConnectionBar
          relayBaseUrl={relayBaseUrl}
          health={health}
          checkingHealth={checkingHealth}
          keyInfo={keyInfo}
          outboundStatus={outboundStatus}
          mailboxMode={mailboxMode}
          lastSyncDetail={lastSyncDetail}
          syncing={syncing}
          onCheckHealth={() => void handleCheckHealth()}
          onOpenConnect={() => setConnectOpen(true)}
          onLockKey={handleLockKey}
          onSync={() => void handleSync()}
          onToggleDemo={() => void handleToggleDemo()}
        />
        {state === "loading" ? <><p>{STATE_COPY.loading.title}</p><SkeletonBar width="100%" height={20} /></> : null}
        {state === "empty" ? <Card><Heading level={2}>{STATE_COPY.empty.title}</Heading><p>{STATE_COPY.empty.detail}</p></Card> : null}
        {state === "denied" || state === "stale" || state === "unknown" || (state === "error" && !engine.journalUnreadable) ? <Card><Heading level={2}>{STATE_COPY[state].title}</Heading><p>{STATE_COPY[state].detail}</p><Button onClick={refresh}>再読み込み</Button></Card> : null}
        <SearchField id="otegami-search" label="メールと下書きを検索" value={query} onInput={(event) => setQuery((event.target as HTMLInputElement).value)} />
        <div className="otegami-toolbar"><ActionButton variant="primary" onClick={() => open("new")} disabled={saving}>下書きを書く</ActionButton><Button variant="text" onClick={refresh}>再読み込み</Button></div>
        {state === "ready" ? <>
          {displayedMessages.length > 0 ? (
            <section className="otegami-proton-section" aria-label={mailboxMode === "demo" ? "デモ受信トレイ" : "復号済み受信トレイ"}>
              <div className="otegami-triage-filter" role="group" aria-label="トリアージ絞り込み">
                <button type="button" className="otegami-filter-chip" aria-pressed={triageFilter === "all"} onClick={() => setTriageFilter("all")}>すべて</button>
                {TRIAGE_CATEGORIES.map((cat) => (
                  <button key={cat} type="button" className="otegami-filter-chip" aria-pressed={triageFilter === cat} onClick={() => setTriageFilter(cat)}>
                    {TRIAGE_LABELS_JA[cat]}
                  </button>
                ))}
              </div>
              <div className="otegami-proton-grid">
                <Card className="otegami-list">
                  <Heading level={2}>{mailboxMode === "demo" ? "デモ受信トレイ" : "受信トレイ（復号済み）"}</Heading>
                  {filteredMessages.length ? (
                    <ul className="otegami-thread-list">
                      {filteredMessages.map((msg) => (
                        <li key={msg.id}>
                          <button
                            type="button"
                            className="otegami-thread-row"
                            aria-current={msg.id === selectedMail?.id ? "page" : undefined}
                            onClick={() => setSelectedMailId(msg.id)}
                          >
                            <strong>{msg.subject || "件名なし"}</strong>
                            <span className="otegami-draft-body">
                              {msg.isDemo ? "[デモ] " : ""}{msg.from} — {msg.triage.summary}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>該当するメールはありません。</p>
                  )}
                </Card>
                <Card className="otegami-detail">
                  <Heading level={2}>メールの詳細</Heading>
                  {selectedMail ? (
                    <DecryptedMessageDetail
                      message={selectedMail}
                      handoffMarker={manimaniMarkers[selectedMail.id]}
                      onToggleManimani={handleToggleManimani}
                      recipientPubB64url={selectedMail.isDemo ? demoRecipientPub : keyInfo?.pubB64url}
                    />
                  ) : (
                    <p>一覧からメールを選んでください。</p>
                  )}
                </Card>
              </div>
            </section>
          ) : null}
          <Card className="otegami-drafts"><Heading level={2}>下書き</Heading>{draftRows.length ? <ul className="otegami-thread-list">{draftRows.map((draft) => <li key={draft.draftId}><button type="button" className="otegami-thread-row" onClick={() => open({ draftId: draft.draftId, recipientAddress: draft.recipientAddress, bodyPreview: draft.bodyPreview })}><strong>{draft.recipientAddress || "宛先なし"}</strong><span className="otegami-draft-body">{draft.bodyPreview || "本文なし"}</span></button></li>)}</ul> : <p>{drafts.data?.length ? "見つかりませんでした。" : "下書きはありません。"}</p>}</Card>
          {threads.data?.length ? <div className="otegami-layout">
            <Card className="otegami-list"><Heading level={2}>受信トレイ</Heading><ul className="otegami-thread-list">{rows.map((thread) => <li key={thread.threadId}><button type="button" className="otegami-thread-row" aria-current={thread.threadId === selected?.threadId ? "page" : undefined} onClick={() => setSelectedId(thread.threadId)}><strong>{String(thread.subject ?? "件名なし")}</strong>{thread.status === "archived" ? <span>アーカイブ済み</span> : null}</button></li>)}</ul></Card>
            <Card className="otegami-detail"><Heading level={2}>メールの詳細</Heading>{selected ? <><p>{String(selected.subject ?? "件名なし")}</p><p>{String(selected.messageCount ?? 0)} 件のメッセージ</p>{selected.status === "archived" ? <p>アーカイブ済み</p> : null}</> : <p>一覧からメールを選んでください。</p>}</Card>
          </div> : null}
        </> : null}
        <p>{outboundStatus.configured ? "外部プロバイダが設定済みです。下書きから確認して実行できます。" : "このアプリでは、まだメールの送受信はできません。"}</p>
      </Stack>
      <Dialog isOpen={editing !== null} onOpenChange={(isOpen) => { if (!isOpen) setEditing(null); }} title={editing === "new" ? "新しい下書き" : "下書きを編集"} footer={<Button onClick={() => setEditing(null)}>閉じる</Button>}>
        {editing ? (
          <DraftForm
            key={editing === "new" ? "new" : editing.draftId}
            draft={editing === "new" ? undefined : editing}
            busy={saving}
            problem={problem}
            outboundConfigured={outboundStatus.configured}
            isEncryptedRelay={outboundConfig.provider === "awai-relay-encrypted"}
            onSave={(to, body) => void save(to, body)}
            onDelete={(id) => void removeDraft(id)}
            onDispatch={outboundStatus.configured ? handleDispatchOutbound : undefined}
          />
        ) : null}
      </Dialog>
      <MailboxConnectDialog
        isOpen={connectOpen}
        onClose={() => setConnectOpen(false)}
        relayBaseUrl={relayBaseUrl}
        inboxId={inboxId}
        bearerKey={bearerKey}
        onChangeRelay={(next) => {
          setRelayBaseUrl(next.relayBaseUrl);
          setInboxId(next.inboxId);
          setBearerKey(next.bearerKey);
        }}
        health={health}
        checkingHealth={checkingHealth}
        onCheckHealth={() => void handleCheckHealth()}
        keyInfo={keyInfo}
        onUnlockKey={handleUnlockKey}
        onLockKey={handleLockKey}
        onSync={handleSync}
        syncing={syncing}
        outboundConfig={outboundConfig}
        onChangeOutbound={setOutboundConfig}
      />
      <Navigation label="おてがみの画面" current="home" items={[{ id: "home", label: "おてがみ", href: "#home" }]} />
    </Container></div>
  );
}
function DraftForm({
  draft,
  busy,
  problem,
  outboundConfigured,
  isEncryptedRelay,
  onSave,
  onDelete,
  onDispatch,
}: {
  draft?: Draft;
  busy: boolean;
  problem: string | null;
  outboundConfigured: boolean;
  isEncryptedRelay: boolean;
  onSave: (to: string, body: string) => void;
  onDelete: (draftId: string) => void;
  onDispatch?: (input: {
    draftId: string;
    to: string;
    subject: string;
    body: string;
    recipientPubB64url?: string;
    confirmed: boolean;
  }) => Promise<{ ok: boolean; detail: string }>;
}) {
  const [to, setTo] = useState(draft?.recipientAddress ?? "");
  const [body, setBody] = useState(draft?.bodyPreview ?? "");
  const [subject, setSubject] = useState("");
  const [recipientPub, setRecipientPub] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchNote, setDispatchNote] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  async function runDispatch() {
    if (!onDispatch) return;
    setDispatching(true);
    setDispatchNote(null);
    try {
      const res = await onDispatch({
        draftId: draft?.draftId ?? "draft-inline",
        to,
        subject,
        body,
        recipientPubB64url: recipientPub.trim() || undefined,
        confirmed,
      });
      setDispatchNote(res.detail);
    } finally {
      setDispatching(false);
    }
  }

  return (
    <Stack>
      <p>{outboundConfigured ? "プロバイダが設定済みです。下書き保存または確認後の送信ができます。" : NOT_SENT}</p>
      <Field id="otegami-to" label="宛先メールアドレス"><input id="otegami-to" type="email" value={to} onChange={(event) => setTo(event.target.value)} /></Field>
      {outboundConfigured ? (
        <Field id="otegami-subject" label="件名"><input id="otegami-subject" type="text" value={subject} onChange={(event) => setSubject(event.target.value)} /></Field>
      ) : null}
      {outboundConfigured && isEncryptedRelay ? (
        <Field id="otegami-recipient-pub" label="相手の X25519 公開鍵（base64url）"><input id="otegami-recipient-pub" type="text" value={recipientPub} onChange={(event) => setRecipientPub(event.target.value)} /></Field>
      ) : null}
      <Field id="otegami-body" label="本文"><textarea id="otegami-body" rows={8} value={body} onChange={(event) => setBody(event.target.value)} /></Field>
      {outboundConfigured ? (
        <label className="otegami-check-label">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          <span>宛先と内容を確認しました</span>
        </label>
      ) : null}
      {problem ? <p role="alert">{problem}</p> : null}
      {dispatchNote ? <p role="status">{dispatchNote}</p> : null}
      {draft && confirming
        ? <><p>この下書きを削除しますか？元に戻せません。</p><div className="otegami-actions"><Button variant="tonal" onClick={() => setConfirming(false)}>やめる</Button><ActionButton variant="primary" onClick={() => onDelete(draft.draftId)} disabled={busy}>削除する</ActionButton></div></>
        : <div className="otegami-actions">
            {draft ? <Button variant="text" onClick={() => setConfirming(true)}>削除</Button> : null}
            <ActionButton variant="primary" onClick={() => onSave(to, body)} disabled={busy || dispatching || (!to.trim() && !body.trim())}>下書きを保存</ActionButton>
            {outboundConfigured && onDispatch ? (
              <Button variant="tonal" onClick={() => void runDispatch()} disabled={busy || dispatching || !to.trim()}>
                {dispatching ? "実行中…" : "送信を実行"}
              </Button>
            ) : null}
          </div>}
    </Stack>
  );
}
