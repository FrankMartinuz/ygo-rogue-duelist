// The road of the opponent screen (android/web/src/campaign/route-lanes.js).
import { expect, test } from "vitest";
import { roadGeometry } from "../../android/web/src/campaign/route-lanes.js";

test.each([1, 2, 3, 4, 5])("%i lanes share the road evenly", (count) => {
  const { edge, rivalsY } = roadGeometry(390, 400, count),
    widths = Array.from(
      { length: count },
      (_, lane) => edge(lane + 1, rivalsY) - edge(lane, rivalsY),
    );
  for (const width of widths) expect(width).toBeCloseTo(widths[0]);
  expect(edge(0, rivalsY) + edge(count, rivalsY)).toBeCloseTo(390);
});
