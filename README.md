# おてがみ (app-otegami) — React screen

The mail list, detail, and compose flow is a React screen over the generated OSDK client. It uses the Phase 0 template shape: `OsdkProvider`, `OsdkThemeProvider`, `@osdk/react` hooks, `@osdk/react-components` primitives, and the `@awai/ui/react` adapter.

## Screens and states

- Mail threads and drafts are read with `useOsdkObjects` over the generated client. No component constructs a second client or writes `fetch`.
- Loading, empty, denied, error, stale, and unknown are distinct states. Unconfirmed states never render zero as a substitute for a value.
- Stories live beside the components in `src/*.stories.tsx` for the single awai-os Storybook glob. Every story covers Light and Dark across the six states.
- Draft creation and archive actions go through `useAction`, which runs `VALIDATE_ONLY` and applies only after a `VALID` receipt. Sending is handed to the canonical `kotoba-client-runtime` broker; there is no app-owned approval button.
- The Android host compiles the shared `awai-system-bars` library and calls `SystemBars.applyForUiMode` on creation and configuration changes. `App.tsx` applies `bind_native` once at the root.

## Legacy contracts

`appview/mailer-mcp-component`, the mailer WASM contracts, `aiueos/mailer_route.cljk`, and the pre-governance React screens remain as contract references. Removing or replacing them is a separate follow-up after the generated OSDK contract and React screen are aligned.

## Develop and test

```console
pnpm install
pnpm run typecheck
pnpm run test:unit
pnpm run build
```

