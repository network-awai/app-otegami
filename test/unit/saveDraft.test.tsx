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
async function start(storage: ReturnType<typeof memoryStorage>, state: "empty" | "ready") {
  const engine = new LocalOsdkEngine({ storage, storageKey: KEY });
  render(<App client={engine.createOsdkClient()} engine={engine} />);
  await screen.findByText(state, {}, WAIT);
  return engine;
}
async function compose() {
  await user.click(screen.getAllByRole("button", { name: "新しいメール" })[0]!);
  const dialog = within(await screen.findByRole("dialog", { name: "新しいメール" }, WAIT));
  await user.type(document.querySelector<HTMLInputElement>("#otegami-to")!, "hana@example.com");
  await user.type(document.querySelector<HTMLTextAreaElement>("#otegami-body")!, "こんにちは");
  return { dialog, save: () => user.click(dialog.getByRole("button", { name: "下書きを保存" })) };
}
const drafts = (engine: LocalOsdkEngine) => engine.list("MailDraft").map((row) => [row.recipientAddress, row.bodyPreview]);
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), WAIT);
const SAVED = [["hana@example.com", "こんにちは"]];

// The screen does not list drafts, so the stored drafts are read from the engine.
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

  it("does not overwrite stored data it could not read", async () => {
    const storage = memoryStorage('{"objects":{"MailDraft"');
    const engine = await start(storage, "empty");
    const { dialog, save } = await compose();
    await save();
    expect(await dialog.findByRole("alert", {}, WAIT)).toHaveTextContent("保存できませんでした。");
    expect(storage.getItem(KEY)).toBe('{"objects":{"MailDraft"');
    expect(drafts(engine)).toEqual([]);
  });
});
