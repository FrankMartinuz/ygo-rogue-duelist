// The interface has one palette (android/web/styles/mobile/_palette.scss). Colours written directly in a partial are the
// exceptions: card colours, Duel Looks and special effects. palette-exceptions.json holds how many each partial has, and
// that number may only go down. The same goes for what is not flat: gradients and see-through colours.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PARTIALS = path.resolve(HERE, "../../android/web/styles/mobile");
const PALETTE_FILE = "_palette.scss";
const ALLOWED = JSON.parse(
  fs.readFileSync(path.join(HERE, "palette-exceptions.json"), "utf8"),
);

const COMMENT_OR_TEXT = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"[^"\n]*"|'[^'\n]*'/g;
// Hex colours in a value (an id selector such as #add is followed by its block) and rgb()/rgba() with plain numbers.
const COLOUR =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b(?![^;{}]*\{)|rgba?\(\s*\d+[\s,]+\d+[\s,]+\d+/gi;
const WHITE_OR_BLACK =
  /^(?:#(?:fff|000)[0-9a-f]?|#(?:ffffff|000000)(?:[0-9a-f]{2})?|rgba?\(\s*(?:255[\s,]+255[\s,]+255|0[\s,]+0[\s,]+0))$/i;

const ownColours = (scss) =>
  (scss.replace(COMMENT_OR_TEXT, "").match(COLOUR) ?? []).filter(
    (colour) => !WHITE_OR_BLACK.test(colour),
  );

// Gradients and see-through colours belong to the same exceptions: the look is flat.
const NOT_FLAT =
  /(?:linear|radial|conic)-gradient\(|rgba\(\s*palette\.|backdrop-filter:\s*(?!none)/g;
const flatBreaks = (scss) =>
  scss.replace(COMMENT_OR_TEXT, "").match(NOT_FLAT)?.length ?? 0;

const partials = fs
  .readdirSync(PARTIALS)
  .filter((name) => name.endsWith(".scss") && name !== PALETTE_FILE);

describe("interface palette", () => {
  it.each(partials)("%s adds no colours of its own", (name) => {
    const colours = ownColours(
      fs.readFileSync(path.join(PARTIALS, name), "utf8"),
    );
    expect(
      colours.length,
      `use palette.$… from ${PALETTE_FILE}; colours found: ${colours.join(" ")}`,
    ).toBeLessThanOrEqual(ALLOWED.colours[name] ?? 0);
  });
  it.each(partials)("%s stays flat", (name) => {
    const scss = fs.readFileSync(path.join(PARTIALS, name), "utf8");
    expect(
      flatBreaks(scss),
      "no gradients, see-through palette colours or blurred backdrops",
    ).toBeLessThanOrEqual(ALLOWED.notFlat[name] ?? 0);
  });
});
