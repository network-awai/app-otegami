import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { OtegamiScreen, type ScreenState } from "../../src/OtegamiScreen.js";
afterEach(cleanup);
const labels: Record<ScreenState, string> = { loading: "メールを読み込んでいます。", empty: "メールはまだありません。", denied: "メールを表示できません。", error: "メールを読み込めませんでした。", stale: "メールが古い可能性があります。", unknown: "メールの状態を確認できません。" };
describe("OtegamiScreen states", () => { it.each(Object.entries(labels) as Array<[ScreenState, string]>)("renders %s distinctly", (state, label) => { render(<OtegamiScreen forcedState={state} />); expect(screen.getByRole("heading", { name: label })).toBeTruthy(); expect(document.querySelector(`[data-state="${state}"]`)).toBeTruthy(); expect(screen.queryByText(state)).toBeNull(); }); it("has a retry control for error", () => { render(<OtegamiScreen forcedState="error" />); expect(screen.getByRole("button", { name: "再読み込み" })).toBeTruthy(); }); });

describe("Otegami touch layout", () => {
  it("keeps the search input at least 44px high and caps the desktop body", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles/otegami.css"), "utf8");
    expect(css).toContain(".otegami-shell .awai-search input { min-block-size: 44px; }");
    expect(css).toMatch(/@media \(min-width: 60rem\)[\s\S]*\.otegami-shell \{ max-inline-size: 960px; margin-inline: auto; \}/);
  });
});

