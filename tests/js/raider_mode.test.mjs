// Raider mode's screens (android/web/src/modes/raider-mode.js).
import { expect, test } from "vitest";
import { runProgress } from "../../android/web/src/campaign/run-progress.js";
import { deckMinimum } from "../../android/web/src/deck/deck-minimum.js";
import {
  raidLossesMarkup,
  raidRowMarkup,
  wheelSlices,
} from "../../android/web/src/modes/raider-mode.js";

const content = { characters: [{ name: "Yami Yugi" }] };

test("the wheel's slices follow the odds and close the circle", () => {
  const slices = wheelSlices([55, 28, 12, 5]);
  expect(slices[0][1]).toBeCloseTo(198);
  expect(slices.at(-1)[1]).toBeCloseTo(360);
});

test("defeats show as marks and the deck keeps 40 cards", () => {
  const run = { raid: { losses: 2 }, round: 0 };
  expect(raidLossesMarkup(run).match(/class="lost"/g)).toHaveLength(2);
  expect(deckMinimum(run)).toBe(40);
});

test("a lost duel is still the next one", () => {
  const timeline = [{ duel: 1, loop: 1, opponent: 0, won: false }];
  const state = (raid) =>
    runProgress({ round: 0, timeline, raid }, { content })[0].state;
  expect(state({ losses: 1 })).toBe("next");
  expect(state(undefined)).toBe("lost");
});

test("duelists with a fixed deck are not offered the mode", () => {
  expect(raidRowMarkup({ copycat: true })).toBe("");
  expect(raidRowMarkup({ name: "Yami Yugi" })).toContain("difficulty-raid");
});
