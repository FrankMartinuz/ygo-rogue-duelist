// The road of the opponent screen (android/web/src/campaign/route-lanes.js).
import { expect, test } from "vitest";
import {
  placeOf,
  roadGeometry,
} from "../../android/web/src/campaign/route-lanes.js";

test.each([
  [390, 400],
  [1440, 560],
])("the stops of every row fit side by side at %i x %i", (width, height) => {
  const road = roadGeometry(width, height);
  for (const away of [1, 2, 3])
    for (const count of [1, 2, 3, 4, 5, 6]) {
      const size = road.size(away, count),
        at = Array.from({ length: count }, (_, i) =>
          road.x(placeOf(i, count), away),
        );
      expect(at[0] - size / 2).toBeGreaterThanOrEqual(0);
      expect(at.at(-1) + size / 2).toBeLessThanOrEqual(width);
      for (let i = 1; i < count; i++)
        expect(at[i] - at[i - 1]).toBeGreaterThan(size);
      if (away === 1) expect(size).toBeGreaterThanOrEqual(44);
    }
  // Rows climb towards the city, and the boss's row stays in the picture.
  expect(road.y(1)).toBeLessThan(road.y(0));
  expect(road.y(3)).toBeGreaterThan(0);
});
