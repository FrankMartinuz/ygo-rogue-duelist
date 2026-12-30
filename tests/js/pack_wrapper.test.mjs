// The generated pack pictures (android/web/src/packs/pack-wrapper.js).
import { expect, test } from "vitest";
import {
  nameLines,
  packWrapper,
} from "../../android/web/src/packs/pack-wrapper.js";

const svgOf = (address) => decodeURIComponent(address.split(",")[1]);

test("a pack always gets the same picture", () => {
  expect(packWrapper("A-1", "Ember Road", 40)).toBe(
    packWrapper("A-1", "Ember Road", 40),
  );
});

test("names are escaped", () => {
  const svg = svgOf(packWrapper("A-2", `<b> & "x"`));
  expect(svg).toContain("&lt;b&gt;");
  expect(svg).not.toContain("<b>");
});

test("long names stop at four lines", () => {
  const lines = nameLines("Lanterns wandering underneath forgotten mountains");
  expect(lines).toHaveLength(4);
  expect(lines[3].endsWith("…")).toBe(true);
});
