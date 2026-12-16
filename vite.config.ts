import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig(({ command }) => ({
  // A shell-level NODE_ENV=development must not ship React's development build in the APK.
  define: command === "build" ? { "process.env.NODE_ENV": JSON.stringify("production") } : {},
  root: resolve(import.meta.dirname, "src"),
  base: "./",
  publicDir: resolve(import.meta.dirname, "vendor/public"),
  plugins: [react()],
  resolve: {
    alias: {
      "@otegami/osdk": resolve(import.meta.dirname, "osdk/sdk/index.ts"),
      // oac-kit uses node:crypto createHash("sha256"); the WebView gets a pure-JS stand-in.
      "node:crypto": resolve(import.meta.dirname, "src/osdk/nodeCryptoShim.ts"),
    },
  },
  build: {
    outDir: resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
    sourcemap: false,
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 2000,
    rolldownOptions: {
      input: resolve(import.meta.dirname, "src/index.html"),
      output: {
        codeSplitting: false,
        entryFileNames: "app.js",
        assetFileNames: (assetInfo) => {
          const name = assetInfo.names?.[0] ?? assetInfo.name ?? "";
          return name.endsWith(".css") ? "style.css" : "assets/[name]-[hash][extname]";
        },
      },
    },
  },
}));
