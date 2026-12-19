import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { OtegamiScreen, type ScreenState } from "../../src/OtegamiScreen.js";
afterEach(cleanup);
const labels: Record<ScreenState, string> = { loading: "メールを読み込んでいます。", empty: "メールはまだありません。", denied: "メールを表示できません。", error: "メールを読み込めませんでした。", stale: "メールが古い可能性があります。", unknown: "メールの状態を確認できません。" };
describe("OtegamiScreen states", () => { it.each(Object.entries(labels) as Array<[ScreenState, string]>)("renders %s distinctly", (state, label) => { render(<OtegamiScreen forcedState={state} />); expect(screen.getByRole("heading", { name: label })).toBeTruthy(); expect(screen.getByText(state)).toBeTruthy(); }); it("has a retry control for error", () => { render(<OtegamiScreen forcedState="error" />); expect(screen.getByRole("button", { name: "再読み込み" })).toBeTruthy(); }); });

