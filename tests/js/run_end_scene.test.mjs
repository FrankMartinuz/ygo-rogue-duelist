import { describe, expect, it } from "vitest";
import { lastOpponent } from "../../android/web/src/campaign/run-end-scene.js";
import { tallyMarkup } from "../../android/web/src/rewards/reward-tally.js";

describe("the end of a run", () => {
  it("shows whoever won the last duel", () => {
    const won = { name: "Mai", won: true },
      lost = { name: "Pegasus", won: false };
    expect(lastOpponent([won, { missing: true }, lost, null])).toBe(lost);
  });
  it("shows the duelist when the lost duel has no record", () => {
    expect(lastOpponent([{ missing: true }, null])).toBe(null);
  });
});

describe("coins after a duel", () => {
  it("keeps the number first, for the count up of juice.js, and goes on to the cards", () => {
    const html = tallyMarkup(
      { total: 78, gold: 478, bests: ["<b>"], notices: "", lines: "" },
      { esc: (text) => text.replaceAll("<", "&lt;") },
    );
    expect(html).toContain('class="reward-tally-total">+78 <img');
    expect(html).toContain('data-do="reward-slots"');
    expect(html).toContain("&lt;b>");
  });
});
