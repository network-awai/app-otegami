# Otegami item 1364 touch and layout evidence

Date: 2026-12-20. Repository: `network-awai/app-otegami`.

## Source change

- `src/styles/otegami.css` raises the shared search input's `min-block-size` from the vendored 28px to 44px inside the Otegami shell, with wrapper padding reduced from 12px to 6px so the 56px search wrapper remains unchanged.
- The Otegami shell is capped at 960px and centered from the 60rem breakpoint.
- The MCP Apps premise is preserved: Otegami continues to render the single `OtegamiScreen` body. No separate MCP-only screen was added.
- Protocol evidence in `awai-os` at revision `adf367f8` records Otegami as `adapter-ready`: no app operations module, descriptor, MCP manifest, or `ui://` resource exists in `app-otegami`. This is a recorded premise gap, not a claim of MCP runtime compatibility.

## Local checks

- `pnpm run typecheck` — passed.
- `pnpm run test:unit` — passed (7 tests).
- `pnpm run build` — passed; Vite production bundle built.
- `pnpm run check:sdk` — passed; 22 SDK files verified byte-for-byte.
- `node osdk/cli.mts validate` — passed with `VALIDATE_ONLY`.
- `check-standard13-react.py` equivalent for this worktree — passed with `@osdk/react` 2.101.0, `@osdk/react-components` 0.75.0, React 19, `.tsx` screen, Storybook story, and system-bars wiring.
- `check-system-bars.py` — passed (14 Tauri apps, 3 Java hosts, no direct bar-color logic outside `packages/awai-system-bars`).
- `pnpm run build:android:vm` — passed after providing the local sibling `awai-os` path expected by the canonical Gradle source-set path; APK SHA-256 `c490a9ae292259df94e03a6d37b8e6838891ef49aee3b0f2ad14f2c481a765dd`.

## Awai VM evidence

Canonical procedures from `awai-os` revision `adf367f8` (`device-procedures.mts`) targeted local VM `127.0.0.1:16520`.

- `standard-app-install` — 2/2 steps ok; `install.json`.
- `standard-app-launch` — 2/2 steps ok; `launch.json`.
- `standard-app-screenshot` — 4/4 steps ok; `home.png` (1920×1080), `screenshot.json`.
- `standard-app-screen-record` — 6/6 steps ok; `flow.mp4` (1920×1080 H.264), `video.json`.

The app rendered the empty Otegami state with the search field, compose control, inbox, and detail panels. The screenshot and recording are from the same rebuilt debug APK installed on the local Awai VM.

## MCP / protocol status

The owner premise requires each Awai app to ship an operations module and expose its app body as an MCP Apps `ui://` resource through the single Itonami MCP app. Otegami has neither an `operations/*.mts` module nor an app screen descriptor, and `awai-os/packages/itonami-mcp-app/apps.json` connects only Yotei and Tanaoroshi. The UI fix was applied only to the existing shared app body so the premise remains compatible; completing the Otegami operations module and `ui://` registration is left as a separate implementation item.
