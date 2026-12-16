import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../../src/App.tsx";
import type { AwaiShell, LaunchTarget, OpenTarget } from "../../src/osdk/awaiShell.ts";
import { createOtegamiRuntime, seedSample } from "../../src/osdk/otegamiRuntime.ts";

export const NOW = new Date("2026-12-16T09:00:00.000Z");

export function setup(opts: { seed?: boolean; launch?: LaunchTarget } = {}) {
  // A fresh in-memory store per test: late writes from a finished test cannot leak into the next one.
  const mem = new Map<string, string>();
  const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
  const runtime = createOtegamiRuntime(storage, () => new Date().toISOString());
  const mailboxId = opts.seed === false ? "" : seedSample(runtime);
  const client = runtime.engine.createOsdkClient();
  const opened: OpenTarget[] = [];
  let launch = opts.launch ?? null;
  const shell: AwaiShell = {
    native: true,
    open: async (t) => {
      opened.push(t);
      return { ok: true };
    },
    launchTarget: async () => {
      const t = launch;
      launch = null;
      return t;
    },
  };
  let seq = 0;
  let seeded = 0;
  const user = userEvent.setup();
  const view = render(
    <App
      client={client}
      services={{
        content: runtime.content,
        shell,
        seedSample: () => {
          seeded++;
        },
        now: () => new Date(),
        newId: (p) => `${p}-t${++seq}`,
      }}
    />,
  );
  return { runtime, mailboxId, opened, user, view, seeded: () => seeded, store: (t: string) => runtime.engine.list(t) };
}

export async function openThread(subject: string) {
  const link = await screen.findByRole("link", { name: new RegExp(subject) });
  await userEvent.click(link);
  return screen.findByRole("heading", { level: 1, name: subject });
}

export const waitLong = (fn: () => void) => waitFor(fn, { timeout: 4000 });
