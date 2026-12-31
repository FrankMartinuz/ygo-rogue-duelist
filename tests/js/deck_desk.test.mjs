// The solo deck editor's card panel (src/deck/deck-desk.js): which copies it counts and what its button does.
import { test, expect } from "vitest";
import { deskCopies, deskMove } from "../../android/web/src/deck/deck-desk.js";

test("the button keeps taking copies out of the Deck side, then puts one back", () => {
  expect(deskMove({ from: "deck", inDeck: 2, outside: 1 })).toBe("remove");
  expect(deskMove({ from: "deck", inDeck: 0, outside: 3 })).toBe("add");
  expect(deskMove({ from: "collection", inDeck: 1, outside: 2 })).toBe("add");
  expect(deskMove({ from: "collection", inDeck: 3, outside: 0 })).toBe(
    "remove",
  );
});

test("copies count by card, and a misprinted copy counts alone", () => {
  const run = { pool: [7, 9, 7, 7], selected: [0, 1], card_mods: { 3: {} } };
  expect(deskCopies(run, 2)).toEqual({ inDeck: 1, outside: 1 });
  expect(deskCopies(run, 3)).toEqual({ inDeck: 0, outside: 1 });
  expect(deskCopies(run, 1)).toEqual({ inDeck: 1, outside: 0 });
});
