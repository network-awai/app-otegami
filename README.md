# おてがみ (app-otegami) — React screen

The mail list, detail, and compose flow is a React screen over the generated OSDK client. It uses the Phase 0 template shape: `OsdkProvider`, `OsdkThemeProvider`, `@osdk/react` hooks, `@osdk/react-components` primitives, and the `@awai/ui/react` adapter.

## Screens and states

- Mail threads and drafts are read with `useOsdkObjects` over the generated client. No component constructs a second client or writes `fetch`.
- Stored data that cannot be read is shown as an error, not as an empty list. It is kept as it is, and the app refuses to save over it.
- Loading, empty, denied, error, stale, and unknown are distinct states. Unconfirmed states never render zero as a substitute for a value.
- Stories live beside the components in `src/*.stories.tsx` for the single awai-os Storybook glob. Every story covers Light and Dark across the six states.
- Creating, changing and deleting a draft go through `useAction`, which runs `VALIDATE_ONLY` and applies only after a `VALID` receipt. The app has no mail transport: a draft is stored on this device, nothing is sent, and the screen never asks for consent to send.
- The Android host compiles the shared `awai-system-bars` library and calls `SystemBars.applyForUiMode` on creation and configuration changes. `App.tsx` applies `bind_native` once at the root.

## Current runtime contracts

The React screen reads and writes through the generated OSDK client in `osdk/sdk/` and the on-device ontology runtime. The generated SDK, ontology metadata, and OSDK runtime remain the contract source for the current app.

## Develop and test

```console
pnpm install
pnpm run typecheck
pnpm run test:unit
pnpm run build
```

