import "../vendor/awai-ui/awai-ui.css";
import "./styles/otegami.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { createAwaiShell } from "./osdk/awaiShell.ts";
import { createOtegamiRuntime, seedSample } from "./osdk/otegamiRuntime.ts";

const runtime = createOtegamiRuntime(localStorage);
const client = runtime.engine.createOsdkClient();
const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Missing #root mount point");
if (createAwaiShell().native) document.documentElement.classList.add("awai-native-host");

createRoot(rootEl).render(
  <StrictMode>
    <App
      client={client}
      services={{
        content: runtime.content,
        shell: createAwaiShell(),
        seedSample: () => {
          seedSample(runtime);
          location.reload();
        },
        now: () => new Date(),
        newId: (prefix) => `${prefix}-${crypto.randomUUID()}`,
      }}
    />
  </StrictMode>,
);
