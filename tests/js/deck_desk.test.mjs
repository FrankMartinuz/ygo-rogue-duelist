// The deck editors' card panel (src/deck/deck-desk.js): which copies it counts and what its button does.
import { test, expect } from "vitest";
import { deckPartsMarkup } from "../../android/web/src/cards/card-search.js";
import { deskCopies, deskMove } from "../../android/web/src/deck/deck-desk.js";
import { deskCopy } from "../../android/web/src/deck/shared-desk.js";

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

test("a move takes a copy from the right side, whichever copy is in the panel", () => {
  const run = { pool: [7, 9, 7, 7], selected: [0, 1], card_mods: { 3: {} } };
  expect(deskCopy(run, 2, "remove")).toBe(0);
  expect(deskCopy(run, 0, "add")).toBe(2);
  expect(deskCopy(run, 1, "add")).toBe(-1);
  expect(deskCopy(run, 3, "add")).toBe(3);
});

test("a deck shows its Extra Deck apart, each part with its own count", () => {
  const draw = (cards) => cards.join(" "),
    isExtra = (card) => card > 100;
  const text = (html) => html.replace(/<[^>]*>/g, "|").replace(/\|+/g, "|");
  expect(text(deckPartsMarkup([1, 101, 2, 3], isExtra, draw))).toBe(
    "|Main Deck |3|1 2 3|Extra Deck |1|101|",
  );
  expect(text(deckPartsMarkup([1, 2], isExtra, draw))).toBe("|1 2|");
});
