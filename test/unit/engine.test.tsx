import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { OsdkProvider, useOsdkAction, useOsdkFunction, useOsdkObjects, useObjectSet } from "@osdk/react";
import { Thread, archiveThread, unreadThreads, unreadCount } from "@otegami/osdk";
import { createOtegamiRuntime, seedSample } from "../../src/osdk/otegamiRuntime.ts";
import { useState } from "react";

let rt0: any;
function Probe({ mailboxId }: { mailboxId: string }) {
  const { data } = useOsdkObjects(Thread, { where: { mailboxId, folder: "inbox" }, orderBy: { lastMessageAt: "desc" } });
  const count = useOsdkFunction(unreadCount, { params: { mailboxId }, dependsOn: ["Thread", "Message"] });
  const fn = useOsdkFunction(unreadThreads, { params: { mailboxId }, dependsOn: ["Thread", "Message"] });
  const unread = useObjectSet(fn.data as never, {});
  const archive = useOsdkAction(archiveThread);
  const [err, setErr] = useState("");
  return (
    <div>
      <p data-testid="inbox">{(data ?? []).map((t) => t.subject).join("|")}</p>
      <p data-testid="count">{String(count.data ?? "")}</p>
      <p data-testid="unread">{(unread.data ?? []).map((t) => (t as { subject?: string }).subject).join("|")}</p>
      <button onClick={() => archive.applyAction({ objectToModifyParameter: "thread-4" }).catch((e) => { console.log("ERR", e?.stack, JSON.stringify(rt0.engine.auditLog.slice(-3))); setErr(String(e)); })}>archive</button>
      <p data-testid="err">{err}</p>
    </div>
  );
}

describe("LocalOntologyEngine through @osdk/react", () => {
  it("serves objects, Functions and actions", async () => {
    const rt = createOtegamiRuntime(localStorage); rt0 = rt;
    const mailboxId = seedSample(rt);
    const client = rt.engine.createOsdkClient();
    render(<OsdkProvider client={client}><Probe mailboxId={mailboxId} /></OsdkProvider>);
    await waitFor(() => expect(screen.getByTestId("inbox").textContent).toBe("写真ありがとう|お届け予定のお知らせ|会議資料を送ります|週末の予定について"));
    await waitFor(() => expect(screen.getByTestId("count").textContent).toBe("3"));
    await waitFor(() => expect(screen.getByTestId("unread").textContent).toBe("写真ありがとう|会議資料を送ります|週末の予定について"));
    screen.getByText("archive").click();
    await waitFor(() => expect(screen.getByTestId("inbox").textContent).toBe("お届け予定のお知らせ|会議資料を送ります|週末の予定について"));
    await waitFor(() => expect(screen.getByTestId("count").textContent).toBe("2"));
    expect(screen.getByTestId("err").textContent).toBe("");
  });
});
