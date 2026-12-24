import "@osdk/react-components/styles.css";
import "@awai/ui/style.css";
import "./styles/otegami.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import { JOURNAL_KEY, openStore, SNAPSHOT_KEY } from "./awai-osdk/store.js";
import { LocalOsdkEngine } from "./osdk/generatedEngine.js";
interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Missing #root mount point");
document.documentElement.classList.add("awai-ui");
const mcp = Boolean((globalThis as { __OTEGAMI_MCP__?: boolean }).__OTEGAMI_MCP__);
const hostStorage = (globalThis as { awaiHostOptions?: { storage?: StorageLike } }).awaiHostOptions?.storage;
const storage = mcp ? hostStorage ?? { getItem: () => null, setItem: () => {} } : globalThis.localStorage;
// On the device a save counts only once it is in the native journal file; localStorage reaches the disk seconds later (AWAI-4391).
const durable = mcp ? undefined : await openStore(globalThis.localStorage, (globalThis as { __TAURI__?: { core?: { invoke?: (command: string, args?: Record<string, unknown>) => Promise<unknown> } } }).__TAURI__?.core?.invoke);
const engine = new LocalOsdkEngine(durable ? { ...durable, storageKey: JOURNAL_KEY } : { storage, storageKey: SNAPSHOT_KEY });
createRoot(rootEl).render(<StrictMode><App client={engine.createOsdkClient()} engine={engine} /></StrictMode>);

