// Shared Challenge Level starts (user, 2026-12-30): one duelist's clear opens the next level for all, up to Level 6.
// The cases are shared with tests/python/test_shared_level_starts.py, which checks the campaign's rule.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { levelText } from "../../android/web/src/campaign/challenge-level.js";
import {
  alternateUnlocked,
  sharedBeaten,
  sharedStart,
  unlockedLevel,
} from "../../android/web/src/campaign/difficulty-preference.js";

const { cases } = JSON.parse(
  readFileSync(
    new URL("../python/fixtures/shared_level_starts.json", import.meta.url),
    "utf8",
  ),
);
const builtInLevels = levelText.length;

describe("shared Challenge Level starts", () => {
  afterEach(() => {
    levelText.length = builtInLevels;
  });

  it.each(cases)("$name", ({ levels, mod_levels = 0, shared, open }) => {
    for (let added = 0; added < mod_levels; added++) {
      levelText.push("Mod level");
    }
    const profile = { character_levels: levels };
    expect(sharedStart(profile)).toBe(shared);
    for (const [duelist, level] of Object.entries(open)) {
      expect(unlockedLevel(profile, duelist)).toBe(level);
    }
  });

  it("names the level that opened the shared start", () => {
    expect(sharedBeaten({ character_levels: {} })).toBe(-1);
    expect(sharedBeaten({ character_levels: { 0: 5, 1: 2 } })).toBe(5);
  });

  it("leaves alternate loadouts to each duelist's own clears", () => {
    const profile = { character_levels: { 0: 5 } };
    expect(alternateUnlocked(profile, 0)).toBe(true);
    expect(alternateUnlocked(profile, 9)).toBe(false);
  });
});
