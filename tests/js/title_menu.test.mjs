// The main menu's buttons (android/web/src/ui/title-menu.js).
import { describe, expect, it, vi } from "vitest";
vi.stubGlobal("document", { documentElement: { style: {} } });
const { titleButtonsMarkup, titleSettingsMarkup } =
  await import("../../android/web/src/ui/title-menu.js");

const row = (label, action) => [label, 0, "", "", action];
const menu = [
  row("Online", "online"),
  row("Continue", "continue"),
  row("New Run", "characters"),
  row("Settings", "settings"),
  row("A mod's mode", "someday"),
];
const text = (label) => label;

describe("main menu", () => {
  it("keeps every entry's place in the menu list, for the tap", () => {
    const markup =
      titleButtonsMarkup(menu, { text }) + titleSettingsMarkup(menu);
    for (const index of menu.keys())
      expect(markup.split(`data-menu="${index}"`)).toHaveLength(2);
  });
  it("puts Continue first, with the run's progress", () => {
    const markup = titleButtonsMarkup(menu, { text, progress: "Duel 2" });
    expect(markup.indexOf("title-continue")).toBeLessThan(
      markup.indexOf("title-characters"),
    );
    expect(markup).toContain("<small>Duel 2</small>");
  });
  it("tells the grid how many tiles the last row holds", () => {
    expect(titleButtonsMarkup(menu, { text })).toContain('data-left="2"');
  });
  it("has no settings icon in a menu without settings", () => {
    expect(titleSettingsMarkup([row("Tag Duels", "tag")])).toBe("");
  });
});
