// The challenge loadout (loadouts.js variant 4): its place in the list, its lock and the character it plays as.
import { describe, expect, it } from "vitest";
import {
  CHALLENGE_VARIANT,
  loadoutCharacter,
  loadoutList,
  loadoutLockText,
  loadoutSelector,
  loadoutUnlocked,
} from "../../android/web/src/campaign/loadouts.js";

const YUGI = 0;
const base = {
  name: "Yami Yugi",
  loadout_name: "Main",
  cards: ["Kuriboh"],
  alternate: { name: "Second" },
  extra_loadouts: [{ name: "Mod loadout", unlock_level: 0 }],
  challenge_loadout: {
    name: "Chaos Knight",
    cards: ["Black Luster Soldier"],
    challenge: { target: 3, text: "Win 3 Ritual duels" },
  },
};
const selector = (profile) =>
  loadoutSelector({
    profile,
    character: YUGI,
    base,
    variant: 0,
    attr: (variant) => `data-variant="${variant}"`,
    esc: String,
  });

describe("challenge loadout", () => {
  it("comes after the alternate and leaves the mod loadout its number", () => {
    expect(loadoutList(base).map((l) => l.variant)).toEqual([
      0,
      1,
      CHALLENGE_VARIANT,
      2,
    ]);
    expect(loadoutCharacter(base, 2).cards).toEqual(["Kuriboh"]);
  });

  it("plays its own cards under the duelist's name", () => {
    const duelist = loadoutCharacter(base, CHALLENGE_VARIANT);
    expect(duelist.name).toBe("Yami Yugi");
    expect(duelist.cards).toEqual(["Black Luster Soldier"]);
  });

  it("opens once the challenge's count is reached", () => {
    const open = (profile) =>
      loadoutUnlocked(profile, YUGI, CHALLENGE_VARIANT, base);
    expect(open({})).toBe(false);
    expect(open({ loadout_challenges: { 0: 2 } })).toBe(false);
    expect(open({ loadout_challenges: { 0: 3 } })).toBe(true);
    expect(open({ variants_unlocked: true })).toBe(true);
    expect(
      loadoutUnlocked({ variants_unlocked: true }, 2, CHALLENGE_VARIANT, {}),
    ).toBe(false);
  });

  it("says how to open every locked loadout, by name when there are several", () => {
    expect(loadoutLockText(base, CHALLENGE_VARIANT)).toBe("Win 3 Ritual duels");
    const both = selector({});
    expect(both).toContain("<b>Second</b>");
    expect(both).toContain("<b>Chaos Knight</b>");
    const one = selector({ character_levels: { 0: 2 } });
    expect(one).toContain("Win 3 Ritual duels");
    expect(one).not.toContain("<b>");
  });
});
