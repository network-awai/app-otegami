import { OtegamiScreen, type ScreenState } from "./OtegamiScreen.js";
const meta = { title: "Otegami/OtegamiScreen", component: OtegamiScreen, args: { forcedState: "empty" as ScreenState }, parameters: { layout: "fullscreen" } };
export default meta;
const states: ScreenState[] = ["loading", "empty", "denied", "error", "stale", "unknown"];
export const LightAndDark = { render: () => <div>{(["light", "dark"] as const).flatMap((theme) => states.map((state) => <div key={`${theme}-${state}`} data-awai-theme={theme} data-state={state}><OtegamiScreen forcedState={state} /></div>))}</div> };

