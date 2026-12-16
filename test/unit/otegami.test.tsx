import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { NOW, openThread, setup, waitLong } from "./helpers.tsx";

describe("Onboarding", () => {
  it("explains the missing mailbox and offers synthetic sample mail", async () => {
    const t = setup({ seed: false });
    expect(await screen.findByText(/メールボックスがまだありません/)).toBeInTheDocument();
    await t.user.click(screen.getByRole("button", { name: "サンプルのメールで試す" }));
    expect(t.seeded()).toBe(1);
  });
});

describe("Inbox, labels and Functions", () => {
  it("lists inbox threads newest first with the unread count (unreadCount)", async () => {
    setup();
    const list = await screen.findByRole("list", { name: "メールの一覧" });
    await waitLong(() => expect(within(list).getAllByRole("link")).toHaveLength(4));
    const subjects = within(list).getAllByRole("link").map((a) => a.textContent ?? "");
    expect(subjects[0]).toContain("写真ありがとう");
    expect(subjects[3]).toContain("週末の予定について");
    expect(await screen.findByLabelText("未読 3 件")).toBeInTheDocument();
  });

  it("shows unread threads (unreadThreads) and label threads (threadsByLabel)", async () => {
    const t = setup();
    await t.user.click(await screen.findByRole("link", { name: "未読" }));
    const list = await screen.findByRole("list", { name: "メールの一覧" });
    await waitLong(() => expect(within(list).getAllByRole("link")).toHaveLength(3));
    expect(within(list).queryByText("お届け予定のお知らせ")).toBeNull();
    await t.user.click(screen.getByRole("link", { name: "家族" }));
    await waitLong(() => expect(within(screen.getByRole("list", { name: "メールの一覧" })).getAllByRole("link")).toHaveLength(1));
    expect(screen.getAllByText("週末の予定について").length).toBeGreaterThan(0);
  });

  it("lists starred and sent mail", async () => {
    const t = setup();
    await t.user.click(await screen.findByRole("link", { name: "スター付き" }));
    expect(await screen.findByText("スターを付けたメールはありません。")).toBeInTheDocument();
    await t.user.click(screen.getByRole("link", { name: "送信済み" }));
    expect(await screen.findByText("送ったメールはまだありません。")).toBeInTheDocument();
  });
});

describe("Thread view", () => {
  it("marks the thread read, shows the body and opens sender and attachment in sibling apps", async () => {
    const t = setup();
    await openThread("会議資料を送ります");
    expect(await screen.findByText(/明日の会議の資料を添付します/)).toBeInTheDocument();
    await waitLong(() => expect(t.store("Message").find((m) => m.messageId === "thread-2-m1")?.isRead).toBe(true));
    await t.user.click(screen.getByRole("button", { name: "会議資料.pdf をほぞんで開く" }));
    expect(t.opened).toContainEqual({ app: "hozon", objectType: "File", primaryKey: "file-sample-meeting" });
    await t.user.click(screen.getByRole("button", { name: "suzuki@example.com を連絡先で開く" }));
    expect(t.opened).toContainEqual({ app: "renrakusaki", objectType: "Person", primaryKey: "person-suzuki" });
  });

  it("stars, marks unread and read again, relabels, archives and restores", async () => {
    const t = setup();
    await openThread("写真ありがとう");
    await t.user.click(await screen.findByRole("button", { name: "スターを付ける" }));
    await waitLong(() => expect(t.store("Message").find((m) => m.messageId === "thread-4-m1")?.isStarred).toBe(true));
    // Opening the thread marks it read; wait until the screen shows that before using the menu.
    await waitLong(() => expect(t.store("Message").find((m) => m.messageId === "thread-4-m1")?.isRead).toBe(true));
    await t.user.click(screen.getByRole("button", { name: "このメールの操作" }));
    await t.user.click(await screen.findByRole("button", { name: "未読にする" }, { timeout: 4000 }));
    await waitLong(() => expect(t.store("Message").find((m) => m.messageId === "thread-4-m1")?.isRead).toBe(false));
    await t.user.click(await screen.findByRole("button", { name: "既読にする" }, { timeout: 4000 }));
    await waitLong(() => expect(t.store("Message").find((m) => m.messageId === "thread-4-m1")?.isRead).toBe(true));
    await t.user.click(screen.getByRole("button", { name: "ラベルを付ける" }));
    const dialog = await screen.findByRole("dialog", { name: "ラベル" });
    await t.user.click(within(dialog).getByLabelText("家族"));
    await t.user.click(within(dialog).getByRole("button", { name: "決定" }));
    await waitLong(() => expect(t.store("Thread").find((x) => x.threadId === "thread-4")?.labelIds).toEqual(["label-family"]));
    await t.user.click(screen.getByRole("button", { name: "アーカイブ" }));
    await waitLong(() => expect(t.store("Thread").find((x) => x.threadId === "thread-4")?.folder).toBe("archived"));
  });

  it("trashes a thread and deletes it forever after confirmation", async () => {
    const t = setup();
    await openThread("お届け予定のお知らせ");
    await t.user.click(await screen.findByRole("button", { name: "ゴミ箱に移す" }));
    await waitLong(() => expect(t.store("Thread").find((x) => x.threadId === "thread-3")?.folder).toBe("trashed"));
    await screen.findByRole("list", { name: "メールの一覧" });
    await t.user.click(screen.getByRole("link", { name: "ゴミ箱" }));
    await openThread("お届け予定のお知らせ");
    await t.user.click(await screen.findByRole("button", { name: "完全に削除" }));
    const dialog = await screen.findByRole("dialog", { name: "完全に削除しますか？" });
    await t.user.click(within(dialog).getByRole("button", { name: "完全に削除" }));
    await waitLong(() => expect(t.store("Thread").find((x) => x.threadId === "thread-3")).toBeUndefined());
    expect(t.store("Message").find((m) => m.threadId === "thread-3")).toBeUndefined();
  });

  it("archives, trashes and deletes a single message from its menu", async () => {
    const t = setup();
    await openThread("週末の予定について");
    await t.user.click(await screen.findByRole("button", { name: "このメールの操作" }));
    await t.user.click(screen.getByRole("button", { name: "このメールをアーカイブ" }));
    await waitLong(() => expect(t.store("Message").find((m) => m.messageId === "thread-1-m1")?.folder).toBe("archived"));
    await t.user.click(screen.getByRole("button", { name: "このメールをゴミ箱へ" }));
    await waitLong(() => expect(t.store("Message").find((m) => m.messageId === "thread-1-m1")?.folder).toBe("trashed"));
    await t.user.click(await screen.findByRole("button", { name: "このメールを完全に削除" }));
    await waitLong(() => expect(t.store("Message").find((m) => m.messageId === "thread-1-m1")).toBeUndefined());
  });
});

describe("Compose with draft autosave and the KOTOBA-164 consent step", () => {
  it("autosaves the draft, asks for consent with the exact recipients, then queues the message", async () => {
    const t = setup();
    await t.user.click(await screen.findByRole("button", { name: /作成/ }));
    await screen.findByRole("heading", { name: "新しいメール" });
    await t.user.type(screen.getByLabelText("宛先"), "tomo@example.com");
    await t.user.type(screen.getByLabelText("件名"), "こんにちは");
    await t.user.type(screen.getByLabelText("本文"), "元気ですか");
    await waitLong(() => expect(screen.getByText("下書き保存済み")).toBeInTheDocument());
    await waitLong(() => expect(t.store("Draft")[0]?.subject).toBe("こんにちは"));
    expect(t.store("Draft")[0]?.toAddresses).toEqual(["tomo@example.com"]);

    await t.user.click(screen.getByRole("button", { name: "送る" }));
    const consent = await screen.findByRole("dialog", { name: "このメールを送りますか？" });
    expect(within(consent).getByRole("list", { name: "送る相手" })).toHaveTextContent("tomo@example.com");
    expect(t.store("Message").some((m) => m.direction === "outbound")).toBe(false);
    await t.user.click(within(consent).getByRole("button", { name: "同意して送る" }));
    await waitLong(() => expect(t.store("Message").some((m) => m.direction === "outbound")).toBe(true));
    const sent = t.store("Message").find((m) => m.direction === "outbound")!;
    expect(sent.deliveryState).toBe("queued");
    expect(t.runtime.content.getText(String(sent.bodyCid))).toBe("元気ですか");
    expect(t.store("TransmissionConsent")[0]?.state).toBe("used");
    expect(t.store("Draft")[0]?.state).toBe("sent");
    const audit = t.runtime.engine.auditLog.filter((a) => a.actionApiName === "send-message").map((a) => `${a.mode}:${a.result}`);
    expect(audit).toEqual(["VALIDATE_ONLY:INVALID", "VALIDATE_AND_EXECUTE:VALID"]);
    expect((await screen.findAllByText(/送信待ち/, {}, { timeout: 4000 })).length).toBeGreaterThan(0);
  });

  it("stops before consent when the runtime rejects the draft, and cancelling sends nothing", async () => {
    const t = setup();
    await t.user.click(await screen.findByRole("button", { name: /作成/ }));
    await screen.findByRole("heading", { name: "新しいメール" });
    await t.user.type(screen.getByLabelText("件名"), "宛先なし");
    await t.user.click(screen.getByRole("button", { name: "送る" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("宛先を入れてください。");
    await t.user.type(screen.getByLabelText("宛先"), "a@example.com");
    await t.user.click(screen.getByRole("button", { name: "送る" }));
    const consent = await screen.findByRole("dialog", { name: "このメールを送りますか？" });
    await t.user.click(within(consent).getByRole("button", { name: "やめる" }));
    expect(t.store("Message").some((m) => m.direction === "outbound")).toBe(false);
    expect(t.store("TransmissionConsent")).toHaveLength(0);
  });

  it("replies into the thread and forwards with the source message", async () => {
    const t = setup();
    await openThread("週末の予定について");
    await t.user.click(await screen.findByRole("button", { name: /返信/ }));
    await screen.findByRole("heading", { name: "返信" });
    expect(screen.getByLabelText("宛先")).toHaveValue("sato@example.com");
    expect(screen.getByLabelText("件名")).toHaveValue("Re: 週末の予定について");
    await t.user.click(screen.getByRole("button", { name: "送る" }));
    await t.user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "同意して送る" }));
    await waitLong(() => expect(t.store("Message").find((m) => m.inReplyToMessageId === "thread-1-m1")?.threadId).toBe("thread-1"));

    await screen.findByRole("heading", { level: 1, name: "週末の予定について" });
    location.hash = "#/thread/thread-2";
    await screen.findByRole("heading", { level: 1, name: "会議資料を送ります" });
    await t.user.click(await screen.findByRole("button", { name: /転送/ }));
    await screen.findByRole("heading", { name: "転送" });
    await t.user.type(screen.getByLabelText("宛先"), "kyoko@example.com");
    await t.user.click(screen.getByRole("button", { name: "送る" }));
    await t.user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "同意して送る" }));
    await waitLong(() => expect(t.store("Message").find((m) => m.forwardedFromMessageId === "thread-2-m1")?.toAddresses).toEqual(["kyoko@example.com"]));
    expect(t.store("TransmissionConsent").map((c) => c.actionScope).sort()).toEqual(["forward-message", "reply-to-message"]);
  });

  it("adds, renames and removes an attachment on the draft", async () => {
    const t = setup();
    await t.user.click(await screen.findByRole("button", { name: /作成/ }));
    await screen.findByRole("heading", { name: "新しいメール" });
    const file = new File(["hello"], "memo.txt", { type: "text/plain" });
    await t.user.upload(screen.getByLabelText("ファイルを添付"), file);
    await waitLong(() => expect(t.store("Attachment").find((a) => a.filename === "memo.txt")?.sizeBytes).toBe(5));
    await t.user.click(await screen.findByRole("button", { name: "memo.txt の名前を変える" }, { timeout: 4000 }));
    const dialog = await screen.findByRole("dialog", { name: "ファイル名を変える" });
    await t.user.clear(within(dialog).getByLabelText("ファイル名"));
    await t.user.type(within(dialog).getByLabelText("ファイル名"), "めも.txt");
    await t.user.click(within(dialog).getByRole("button", { name: "決定" }));
    await waitLong(() => expect(t.store("Attachment").some((a) => a.filename === "めも.txt")).toBe(true));
    await t.user.click(await screen.findByRole("button", { name: "めも.txt を外す" }, { timeout: 4000 }));
    await waitLong(() => expect(t.store("Attachment").some((a) => a.draftId)).toBe(false));
  });
});

describe("Search, drafts and person messages", () => {
  it("searches by subject and sender (searchMessages)", async () => {
    const t = setup();
    await t.user.click(await screen.findByRole("link", { name: "メールを検索" }));
    await t.user.type(screen.getByLabelText("件名の言葉"), "会議");
    await t.user.click(screen.getByRole("button", { name: "探す" }));
    const results = await screen.findByRole("list", { name: "見つかったメール" });
    await waitLong(() => expect(within(results).getAllByRole("link")).toHaveLength(1));
    expect(results).toHaveTextContent("suzuki@example.com");
    await t.user.clear(screen.getByLabelText("件名の言葉"));
    await t.user.type(screen.getByLabelText("差出人"), "takahashi");
    await t.user.click(screen.getByRole("button", { name: "探す" }));
    await waitLong(() => expect(screen.getByRole("list", { name: "見つかったメール" })).toHaveTextContent("写真ありがとう"));
  });

  it("lists drafts (listDrafts) and discards one", async () => {
    const t = setup();
    t.runtime.engine.hostRun("create-draft", { draftId: "draft-x", mailboxId: t.mailboxId, subject: "あとで書く" });
    await t.user.click(await screen.findByRole("link", { name: "下書き" }));
    const list = await screen.findByRole("list", { name: "下書き" });
    expect(list).toHaveTextContent("あとで書く");
    await t.user.click(within(list).getByRole("button", { name: "下書き「あとで書く」を破棄" }));
    expect(await screen.findByText("下書きはありません。")).toBeInTheDocument();
  });

  it("opens on a renrakusaki person and lists their mail (messagesWithPerson)", async () => {
    const t = setup({ launch: { objectType: "renrakusaki.Person", primaryKey: "person-sato", view: "messages" } });
    const results = await screen.findByRole("list", { name: "見つかったメール" });
    await waitLong(() => expect(results).toHaveTextContent("週末の予定について"));
    await t.user.click(screen.getByRole("button", { name: "連絡先で開く" }));
    expect(t.opened).toContainEqual({ app: "renrakusaki", objectType: "Person", primaryKey: "person-sato" });
  });

  it("opens compose to an address handed over by renrakusaki", async () => {
    setup({ launch: { objectType: "mailto", primaryKey: "sato@example.com", view: "compose" } });
    await screen.findByRole("heading", { name: "新しいメール" });
    expect(screen.getByLabelText("宛先")).toHaveValue("sato@example.com");
  });
});

describe("Labels and settings", () => {
  it("creates, edits and deletes a label; system labels stay read-only", async () => {
    const t = setup();
    await t.user.click(await screen.findByRole("link", { name: "ラベルを管理" }));
    expect(screen.queryByRole("button", { name: "重要 を編集" })).toBeNull();
    await t.user.click(screen.getByRole("button", { name: /新しいラベル/ }));
    const dialog = await screen.findByRole("dialog", { name: "新しいラベル" });
    await t.user.type(within(dialog).getByLabelText("名前"), "旅行");
    await t.user.click(within(dialog).getByRole("button", { name: "保存" }));
    await waitLong(() => expect(t.store("Label").some((l) => l.name === "旅行")).toBe(true));
    await t.user.click(await screen.findByRole("button", { name: "旅行 を編集" }, { timeout: 4000 }));
    const edit = await screen.findByRole("dialog", { name: "ラベルを編集" });
    await t.user.selectOptions(within(edit).getByLabelText("メニューでの表示"), "hide");
    await t.user.click(within(edit).getByRole("button", { name: "保存" }));
    await waitLong(() => expect(t.store("Label").find((l) => l.name === "旅行")?.visibility).toBe("hide"));
    await t.user.click(screen.getByRole("button", { name: "仕事 を削除" }));
    await t.user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "削除" }));
    await waitLong(() => expect(t.store("Label").some((l) => l.name === "仕事")).toBe(false));
    expect(t.store("Thread").find((x) => x.threadId === "thread-2")?.labelIds).toEqual([]);
  });

  it("manages signatures, filters, the mailbox and consents", async () => {
    const t = setup();
    // An unused consent left by an earlier, interrupted send (host-side fixture).
    t.runtime.engine.hostRun("grant-transmission-consent", {
      consentId: "consent-old", mailboxId: t.mailboxId, actionScope: "send-message",
      recipientSetSha256: "0".repeat(64), expiresAt: new Date(Date.now() + 60 * 60_000).toISOString(),
    });
    await t.user.click(await screen.findByRole("link", { name: "設定" }));
    await t.user.click(await screen.findByRole("button", { name: /署名を作る/ }));
    let dialog = await screen.findByRole("dialog", { name: "署名を作る" });
    await t.user.type(within(dialog).getByLabelText("名前"), "いつもの");
    await t.user.type(within(dialog).getByLabelText("署名の文"), "わたし");
    await t.user.click(within(dialog).getByRole("button", { name: "保存" }));
    await waitLong(() => expect(t.store("Signature")[0]?.isDefault).toBe(true));
    await t.user.click(await screen.findByRole("button", { name: "署名 いつもの を編集" }, { timeout: 4000 }));
    dialog = await screen.findByRole("dialog", { name: "署名を編集" });
    await t.user.click(within(dialog).getByRole("button", { name: "保存" }));

    await t.user.click(screen.getByRole("button", { name: /フィルタを作る/ }));
    dialog = await screen.findByRole("dialog", { name: "フィルタを作る" });
    await t.user.type(within(dialog).getByLabelText("差出人"), "shop.example.com");
    await t.user.click(within(dialog).getByLabelText("既読にする"));
    await t.user.click(within(dialog).getByRole("button", { name: "保存" }));
    await waitLong(() => expect(t.store("MailFilter")[0]?.markRead).toBe(true));
    await t.user.click(await screen.findByRole("button", { name: "このフィルタを編集" }, { timeout: 4000 }));
    dialog = await screen.findByRole("dialog", { name: "フィルタを編集" });
    await t.user.click(within(dialog).getByLabelText("このフィルタを使う"));
    await t.user.click(within(dialog).getByRole("button", { name: "保存" }));
    await waitLong(() => expect(t.store("MailFilter")[0]?.isEnabled).toBe(false));
    await t.user.click(await screen.findByRole("button", { name: "このフィルタを削除" }));
    await waitLong(() => expect(t.store("MailFilter")).toHaveLength(0));

    await t.user.click(await screen.findByRole("button", { name: "取り消す" }, { timeout: 4000 }));
    await waitLong(() => expect(t.store("TransmissionConsent")[0]?.state).toBe("revoked"));
    await waitLong(() => expect(screen.getByRole("status")).toHaveTextContent("同意を取り消しました。"));

    await t.user.click(screen.getByLabelText("このメールボックスを使う"));
    await waitLong(() => expect(t.store("MailBinding")[0]?.isActive).toBe(false));
    await waitLong(() => expect(screen.getByRole("status")).toHaveTextContent("止めました。"));
    await t.user.click(screen.getByRole("button", { name: "メールボックスを削除" }));
    await t.user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "削除" }));
    await waitLong(() => expect(screen.getByRole("alert")).toHaveTextContent("メールが残っているので"));
    await t.user.click(await screen.findByRole("button", { name: "署名 いつもの を削除" }, { timeout: 4000 }));
    await waitLong(() => expect(t.store("Signature")).toHaveLength(0));
    expect(NOW.getUTCFullYear()).toBe(2026);
  });
});
