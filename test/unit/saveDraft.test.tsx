// AWAI-4687: drives the real screen with the real on-device engine.
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../../src/App.js";
import { LocalOsdkEngine } from "../../src/osdk/generatedEngine.js";

afterEach(cleanup);
const WAIT = { timeout: 8000 };
const KEY = "mail";
const user = userEvent.setup();

function memoryStorage(initial?: string) {
  const map = new Map<string, string>(initial === undefined ? [] : [[KEY, initial]]);
  const storage = {
    full: false,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (storage.full) throw new Error("QuotaExceededError");
      map.set(key, value);
    },
  };
  return storage;
}
async function start(storage: ReturnType<typeof memoryStorage>, state: "empty" | "ready" | "error") {
  const engine = new LocalOsdkEngine({ storage, storageKey: KEY });
  render(<App client={engine.createOsdkClient()} engine={engine} />);
  await waitFor(() => expect(document.querySelector(`[data-state="${state}"]`)).toBeTruthy(), WAIT);
  return engine;
}
async function compose() {
  await user.click(screen.getAllByRole("button", { name: "下書きを書く" })[0]!);
  const dialog = within(await screen.findByRole("dialog", { name: "新しい下書き" }, WAIT));
  await user.type(document.querySelector<HTMLInputElement>("#otegami-to")!, "hana@example.com");
  await user.type(document.querySelector<HTMLTextAreaElement>("#otegami-body")!, "こんにちは");
  return { dialog, save: () => user.click(dialog.getByRole("button", { name: "下書きを保存" })) };
}
const drafts = (engine: LocalOsdkEngine) => engine.list("MailDraft").map((row) => [row.recipientAddress, row.bodyPreview]);
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), WAIT);
const SAVED = [["hana@example.com", "こんにちは"]];

const openDraft = async (name: RegExp) => {
  await user.click(await screen.findByRole("button", { name }, WAIT));
  return within(await screen.findByRole("dialog", { name: "下書きを編集" }, WAIT));
};

const UNREADABLE = [
  '{"objects":{"MailDraft"',
  '{"schema":"awai.ontology.snapshot.v2","objects":{}}',
  '{"schema":"awai.ontology.snapshot.v1","items":[]}',
  '{"schema":"awai.ontology.snapshot.v1","objects":{"MailDraft":{"d1":"text"}}}',
  "[]",
];

describe("saving a draft (AWAI-4687)", () => {
  it("stores the draft and keeps it for the next start", async () => {
    const storage = memoryStorage();
    const engine = await start(storage, "empty");
    const { save } = await compose();
    await save();
    await closed();
    expect(drafts(engine)).toEqual(SAVED);
    expect(await screen.findByText("下書きを保存しました。", {}, WAIT)).toBeInTheDocument();

    cleanup();
    expect(drafts(await start(storage, "ready"))).toEqual(SAVED);
  });

  it("keeps the dialog and the text when saving fails, and saves once on retry", async () => {
    const storage = memoryStorage();
    const engine = await start(storage, "empty");
    const { dialog, save } = await compose();
    storage.full = true;
    await save();
    expect(await dialog.findByRole("alert", {}, WAIT)).toHaveTextContent("保存できませんでした。");
    expect(document.querySelector("#otegami-to")).toHaveValue("hana@example.com");
    expect(document.querySelector("#otegami-body")).toHaveValue("こんにちは");
    expect(drafts(engine)).toEqual([]);
    storage.full = false;
    await save();
    await closed();
    expect(drafts(engine)).toEqual(SAVED);
  });

  it("says that nothing is sent, and offers no way to send", async () => {
    await start(memoryStorage(), "empty");
    const { dialog } = await compose();
    expect(dialog.getByText("下書きはこの端末に保存します。メールは送信しません。")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /送/ })).toBeNull();
    expect(document.body.textContent).not.toMatch(/同意|許可/);
  });

  it("lists a draft, opens it again and stores the change in the same draft", async () => {
    const storage = memoryStorage();
    const engine = await start(storage, "empty");
    await (await compose()).save();
    await closed();
    const [created] = engine.list("MailDraft");

    cleanup();
    const next = await start(storage, "ready");
    const dialog = await openDraft(/hana@example\.com/);
    expect(document.querySelector("#otegami-to")).toHaveValue("hana@example.com");
    const body = document.querySelector<HTMLTextAreaElement>("#otegami-body")!;
    expect(body).toHaveValue("こんにちは");
    await user.type(body, "、花さん");
    await user.click(dialog.getByRole("button", { name: "下書きを保存" }));
    await closed();
    expect(await screen.findByRole("button", { name: /こんにちは、花さん/ }, WAIT)).toBeInTheDocument();
    expect(next.list("MailDraft")).toHaveLength(1);
    expect(next.list("MailDraft")[0]).toMatchObject({ draftId: created!.draftId, createdAt: created!.createdAt, bodyPreview: "こんにちは、花さん" });
    expect(next.list("MailDraft")[0]).not.toHaveProperty("objectToModifyParameter");
  });

  it("deletes a draft after asking, also for the next start", async () => {
    const storage = memoryStorage();
    const engine = await start(storage, "empty");
    await (await compose()).save();
    await closed();
    const dialog = await openDraft(/hana@example\.com/);
    await user.click(dialog.getByRole("button", { name: "削除" }));
    expect(engine.list("MailDraft")).toHaveLength(1);
    await user.click(dialog.getByRole("button", { name: "削除する" }));
    await closed();
    await waitFor(() => expect(screen.queryByRole("button", { name: /hana@example\.com/ })).toBeNull(), WAIT);
    expect(engine.list("MailDraft")).toEqual([]);

    cleanup();
    await start(storage, "empty");
  });

  it.each(UNREADABLE)("says that stored data could not be read and keeps it: %s", async (stored) => {
    const storage = memoryStorage(stored);
    const engine = await start(storage, "error");
    expect(screen.getByRole("alert")).toHaveTextContent("保存内容を読めません。元のデータは保持し、上書きを停止しました。");
    expect(screen.queryByText("メールはまだありません。")).toBeNull();
    const { dialog, save } = await compose();
    await save();
    expect(await dialog.findByRole("alert", {}, WAIT)).toHaveTextContent("保存内容を読めないため、保存していません。");
    expect(document.querySelector("#otegami-body")).toHaveValue("こんにちは");
    expect(storage.getItem(KEY)).toBe(stored);
    expect(drafts(engine)).toEqual([]);
  });
});
