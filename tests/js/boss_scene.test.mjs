// The boss screen's colour (android/web/src/campaign/boss-scene.js).
import { describe, expect, it } from "vitest";
import { toneOf } from "../../android/web/src/campaign/boss-scene.js";

const pixels = (...colours) => colours.flat();
const BLUE = [40, 90, 200, 255],
  RED = [200, 40, 60, 255],
  SKIN = [240, 200, 160, 255],
  CLEAR = [200, 40, 60, 0];

describe("the boss's colour", () => {
  it("is the one the portrait has most of", () => {
    expect(toneOf(pixels(BLUE, BLUE, RED))).toBe("blue");
    expect(toneOf(pixels(RED, RED, BLUE))).toBe("red");
  });
  it("ignores skin and see-through pixels", () => {
    expect(toneOf(pixels(SKIN, SKIN, SKIN, CLEAR, CLEAR, BLUE))).toBe("blue");
  });
  it("is red when a portrait has no colour", () => {
    expect(toneOf(pixels([90, 90, 90, 255]))).toBe("red");
  });
});
