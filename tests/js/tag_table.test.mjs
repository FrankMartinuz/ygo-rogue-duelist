// The Tag duel's portraits and turn order (android/web/src/duel/tag-table.js).
import { describe, expect, it } from "vitest";
import {
  tagTable,
  turnOrder,
  turnOrderMarkup,
} from "../../android/web/src/duel/tag-table.js";

const characters = [
  { name: "Yugi", sprite: "yugi.png" },
  { name: "Joey", sprite: "joey.png" },
  { name: "Rex", sprite: "rex.png" },
];
const names = [
  ["Yugi", "Joey"],
  ["Rex", "<Weevil>"],
];

describe("tag table", () => {
  it("exists only with two duelists a side", () => {
    expect(tagTable({ player: 0 }, characters)).toBeNull();
    expect(
      tagTable({ tag: { pvp: true, names, activeSeats: [0, 0] } }, characters),
    ).toBeNull();
    expect(
      tagTable(
        { freeTag: { names, activeSeats: [1, 0] }, player: 1 },
        characters,
      ),
    ).toMatchObject({ active: [1, 0], turn: 1 });
  });
  it("lists the four turns ahead: teams alternate, partners swap", () => {
    expect(turnOrder({ active: [0, 0], turn: 0 })).toEqual([
      [0, 0],
      [1, 1],
      [0, 1],
      [1, 0],
    ]);
  });
  it("escapes names", () => {
    const table = tagTable(
      { freeTag: { names, activeSeats: [0, 0] } },
      characters,
    );
    expect(turnOrderMarkup(table)).toContain("&lt;Weevil&gt;");
  });
});
