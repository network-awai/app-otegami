import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@otegami/osdk": resolve(import.meta.dirname, "osdk/sdk/index.ts"),
      "@awai/ui/react": resolve(import.meta.dirname, "vendor/awai-ui/react/index.js"),
    },
  },
  test: {
    environment: "happy-dom",
    globals: true,
    include: [
      "test/unit/display.test.tsx",
      "test/unit/journal.test.tsx",
      "test/unit/otegami-react.test.tsx",
      "test/unit/operations.test.ts",
      "test/unit/saveDraft.test.tsx",
      "test/unit/crypto.test.ts",
      "test/unit/relayClient.test.ts",
      "test/unit/privateHost.test.ts",
      "test/unit/outboundAndHozon.test.ts",
      "test/unit/affectAdvisory.test.ts",
      "test/unit/protonUi.test.tsx",
    ],
    setupFiles: ["test/unit/setup.ts"],
    testTimeout: 20000,
    server: {
      deps: {
        inline: ["@osdk/react-components", /^@blueprintjs\//],
      },
    },
  },
});
