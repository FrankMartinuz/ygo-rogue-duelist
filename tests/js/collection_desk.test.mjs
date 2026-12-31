// The parts of the Collection's pages (src/collection/collection-desk.js) and the rarities of the pack window (mockups 30-38).
import { expect, it } from "vitest";
import {
  collectionNav,
  filterToggle,
  kindTabs,
  progressLine,
} from "../../android/web/src/collection/collection-desk.js";
import { packRarities } from "../../android/web/src/packs/pack-inspection.js";

it("shows every section with its full and short name, one of them open", () => {
  const html = collectionNav(
    [
      ["cards", "Cards"],
      ["decks", "My decks", "Decks"],
    ],
    "decks",
  );
  expect(html.match(/data-do="collection-kind"/g)).toHaveLength(2);
  expect(html).toContain('<span class="tab-full">My decks</span>');
  expect(html).toContain('<span class="tab-short">Decks</span>');
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
});
it("counts the filters that are set, and marks the chosen tab", () => {
  expect(filterToggle(0)).not.toContain("<b ");
  expect(filterToggle(2)).toContain("<b data-no-i18n>2</b>");
  expect(
    kindTabs(
      [
        ["a", "A"],
        ["b", "B"],
      ],
      "data-x",
      "b",
      "Kinds",
    ),
  ).toContain('data-x="b" aria-pressed="true"');
  expect(progressLine(0, 0, "found")).toContain('max="1" value="0"');
});
it("files a card under its rarest printed rarity", () => {
  const { rank, name } = packRarities({
    rarities: {
      1: ["Common", "Ultra Rare"],
      2: ["Ultraparallel"],
      3: ["Rare"],
    },
  });
  expect([1, 2, 3, 4].map(name)).toEqual([
    "Ultra Rare",
    "Common",
    "Rare",
    "Common",
  ]);
  expect(rank(1)).toBeLessThan(rank(3));
  expect(packRarities({ common: [1] })).toBe(null);
});
