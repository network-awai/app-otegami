import "@osdk/react-components/styles.css";
import "@awai/ui/style.css";
import "../vendor/awai-ui/kotoba-client-consent.css";
import "./styles/otegami.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import { LocalOsdkEngine } from "./osdk/generatedEngine.js";
interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Missing #root mount point");
document.documentElement.classList.add("awai-ui");
const mcp = Boolean((globalThis as { __OTEGAMI_MCP__?: boolean }).__OTEGAMI_MCP__);
const hostStorage = (globalThis as { awaiHostOptions?: { storage?: StorageLike } }).awaiHostOptions?.storage;
const storage = mcp ? hostStorage ?? { getItem: () => null, setItem: () => {} } : globalThis.localStorage;
const engine = new LocalOsdkEngine({ storage, storageKey: "network.awai.otegami.react.v1" });
createRoot(rootEl).render(<StrictMode><App client={engine.createOsdkClient()} engine={engine} /></StrictMode>);

