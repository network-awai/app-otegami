import { useEffect, useState } from "react";
import { useOsdkFunction, useOsdkObjects } from "@osdk/react";
import { Label, MailBinding, unreadCount } from "@otegami/osdk";
import { go, href, useRoute, useServices } from "../app/services.tsx";
import { ThreadList, type ListKind } from "./ThreadList.tsx";
import { ThreadView } from "./ThreadView.tsx";
import { Compose, useStartCompose } from "./Compose.tsx";
import { SearchView } from "./SearchView.tsx";
import { DraftsView } from "./DraftsView.tsx";
import { LabelsView } from "./LabelsView.tsx";
import { SettingsView } from "./SettingsView.tsx";
import { PersonMessages } from "./PersonMessages.tsx";

export function MailApp() {
  const { data: mailboxes, isLoading } = useOsdkObjects(MailBinding, {});
  const mailbox = (mailboxes ?? []).find((m) => m.isActive) ?? mailboxes?.[0];
  if (isLoading && !mailboxes) return <p className="o-center awai-muted">読み込み中…</p>;
  if (!mailbox) return <Onboarding />;
  return <Mailbox mailboxId={mailbox.bindingId} address={mailbox.aliasAddress ?? ""} active={mailbox.isActive === true} />;
}

function Onboarding() {
  const { seedSample } = useServices();
  return (
    <main className="awai-container o-onboarding">
      <div className="awai-stack">
        <h1 className="awai-heading">おてがみ</h1>
        <p>メールボックスがまだありません。Awai OS がこの端末のアドレスを用意すると、ここでメールを読んだり書いたりできます。</p>
        <p className="awai-muted awai-caption">この端末の外へは何も送りません。送るときは、そのたびに確認します。</p>
        <button type="button" className="awai-button awai-button--primary" onClick={seedSample}>
          サンプルのメールで試す
        </button>
        <p className="awai-muted awai-caption">サンプルは example.com の架空のアドレスだけを使います。</p>
      </div>
    </main>
  );
}

function Mailbox({ mailboxId, address, active }: { mailboxId: string; address: string; active: boolean }) {
  const route = useRoute();
  const { shell } = useServices();
  const [drawer, setDrawer] = useState(false);
  const startCompose = useStartCompose(mailboxId);
  const [section, id] = route.path;

  // Sibling apps (renrakusaki) open Otegami on a person or to write to an address (Awai Shell host v1).
  useEffect(() => {
    const take = async () => {
      const t = await shell.launchTarget();
      if (!t) return;
      if (t.objectType === "renrakusaki.Person" && t.view !== "compose") go(href("person", t.primaryKey));
      else if (t.objectType === "mailto" || t.view === "compose") void startCompose({ to: t.objectType === "mailto" ? [t.primaryKey] : [] });
    };
    void take();
    addEventListener("focus", take);
    return () => removeEventListener("focus", take);
  }, [shell, startCompose]);

  useEffect(() => setDrawer(false), [route]);

  let body;
  let title = "受信トレイ";
  const list = (kind: ListKind, t: string) => {
    title = t;
    return <ThreadList mailboxId={mailboxId} kind={kind} />;
  };
  switch (section) {
    case undefined:
    case "inbox":
      body = list({ type: "folder", folder: "inbox" }, "受信トレイ");
      break;
    case "unread":
      body = list({ type: "unread" }, "未読");
      break;
    case "starred":
      body = list({ type: "starred" }, "スター付き");
      break;
    case "sent":
      body = list({ type: "sent" }, "送信済み");
      break;
    case "folder":
      body = list({ type: "folder", folder: id as "archived" | "trashed" | "spam" }, FOLDER_NAMES[id] ?? "フォルダ");
      break;
    case "label":
      body = list({ type: "label", labelId: id }, "ラベル");
      break;
    case "thread":
      return <ThreadView mailboxId={mailboxId} threadId={id} />;
    case "compose":
      return <Compose mailboxId={mailboxId} draftId={id} forwardFrom={route.query.get("forward") ?? undefined} />;
    case "search":
      title = "検索";
      body = <SearchView mailboxId={mailboxId} />;
      break;
    case "drafts":
      title = "下書き";
      body = <DraftsView mailboxId={mailboxId} />;
      break;
    case "labels":
      title = "ラベルの管理";
      body = <LabelsView mailboxId={mailboxId} />;
      break;
    case "settings":
      title = "設定";
      body = <SettingsView mailboxId={mailboxId} />;
      break;
    case "person":
      title = "この人とのメール";
      body = <PersonMessages personId={id} />;
      break;
    default:
      body = list({ type: "folder", folder: "inbox" }, "受信トレイ");
  }

  return (
    <div className="o-shell">
      <header className="o-appbar">
        <button type="button" className="o-icon-button" aria-label="メニューを開く" aria-expanded={drawer} aria-controls="o-drawer" onClick={() => setDrawer((d) => !d)}>
          <span aria-hidden="true">☰</span>
        </button>
        <h1 className="o-appbar-title">{title}</h1>
        <a className="o-icon-button" href={href("search")} aria-label="メールを検索">
          <span aria-hidden="true">🔍</span>
        </a>
      </header>
      <Drawer open={drawer} mailboxId={mailboxId} address={address} section={section} id={id} onClose={() => setDrawer(false)} />
      <main className="o-main" id="o-main">
        {!active && <p className="awai-status">このメールボックスは止まっています。読むことはできますが、送れません。</p>}
        {body}
      </main>
      <button type="button" className="o-fab awai-button awai-button--primary" onClick={() => void startCompose({})}>
        ✎ 作成
      </button>
    </div>
  );
}

const FOLDER_NAMES: Record<string, string> = { archived: "アーカイブ", trashed: "ゴミ箱", spam: "迷惑メール" };

function Drawer(props: { open: boolean; mailboxId: string; address: string; section?: string; id?: string; onClose: () => void }) {
  const { data: labels } = useOsdkObjects(Label, { where: { mailboxId: props.mailboxId }, orderBy: { name: "asc" } });
  const unread = useOsdkFunction(unreadCount, { params: { mailboxId: props.mailboxId }, dependsOn: ["Thread", "Message"] });
  const cur = (s: string, i?: string) => (props.section ?? "inbox") === s && (i === undefined || props.id === i) ? "page" : undefined;
  const item = (to: string, label: string, s: string, i?: string, badge?: number) => (
    <li>
      <a href={to} aria-current={cur(s, i)}>
        <span>{label}</span>
        {badge ? <span className="o-badge" aria-label={`未読 ${badge} 件`}>{badge}</span> : null}
      </a>
    </li>
  );
  const visible = (labels ?? []).filter((l) => l.visibility !== "hide");
  return (
    <>
      {props.open && <div className="o-drawer-scrim" onClick={props.onClose} />}
      <nav id="o-drawer" className="o-drawer" data-open={props.open} aria-label="メールの場所">
        <p className="o-drawer-account awai-caption awai-muted">{props.address}</p>
        <ul>
          {item(href("inbox"), "受信トレイ", "inbox", undefined, Number(unread.data ?? 0))}
          {item(href("unread"), "未読", "unread")}
          {item(href("starred"), "スター付き", "starred")}
          {item(href("sent"), "送信済み", "sent")}
          {item(href("drafts"), "下書き", "drafts")}
          {item(href("folder", "archived"), "アーカイブ", "folder", "archived")}
          {item(href("folder", "spam"), "迷惑メール", "folder", "spam")}
          {item(href("folder", "trashed"), "ゴミ箱", "folder", "trashed")}
        </ul>
        <h2 className="o-drawer-heading awai-caption">ラベル</h2>
        <ul>
          {visible.map((l) => (
            <li key={l.labelId}>
              <a href={href("label", l.labelId)} aria-current={cur("label", l.labelId)}>
                <span className="o-dot" style={{ background: l.color ?? "var(--awai-muted)" }} aria-hidden="true" />
                <span>{l.name}</span>
              </a>
            </li>
          ))}
          {item(href("labels"), "ラベルを管理", "labels")}
        </ul>
        <ul>{item(href("settings"), "設定", "settings")}</ul>
      </nav>
    </>
  );
}
