// The Synchro era's relics and boss curses (game/relics/synchro_relics.py) in the real core, with the Lua passives.py
// writes. Everything outside the duel: tests/python/test_synchro_era.py.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  MobileDuel,
  M,
  R,
  I,
  B,
  L,
} from "../../android/web/src/engine/duel.js";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const json = (p) =>
  JSON.parse(
    fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""),
  );
const cards = json("assets/data/era-cards.json");
const id = (name) => cards.find((c) => c.name === name).id;
const JUNK_SYNCHRON = id("Junk Synchron"); // Tuner, Level 3
const SPEED_WARRIOR = id("Speed Warrior"); // Level 2
const SONIC_CHICK = id("Sonic Chick"); // Level 1
const BATTLE_OX = id("Battle Ox"); // Level 4
const KURIBOH = id("Kuriboh");
const JUNK_WARRIOR = id("Junk Warrior"); // Level 5
const GAIA_KNIGHT = id("Gaia Knight, the Force of Earth"); // Level 6
const STARDUST_DRAGON = id("Stardust Dragon"); // Level 8
const NITRO_WARRIOR = id("Nitro Warrior"); // needs Nitro Synchron
const GAIA_ATTACK = 2600;
const START_LP = 8000;
// "a+b": a run that owns both relics; "curse:x": a duel under that boss curse.
const KEYS = [
  "",
  "engine_revs",
  "free_gear",
  "green_light",
  "double_trail",
  "burning_exhaust",
  "cursed_souped_up_engine",
  "beyond_the_limit",
  "perpetual_motor",
  "beyond_the_limit+perpetual_motor",
  "curse:handbrake",
  "curse:head_to_head",
];
const scripts = JSON.parse(
  execFileSync(
    path.join(ROOT, "python/python.exe"),
    [
      "-B",
      "-c",
      "import sys,json;sys.path.insert(0,'game');import game_path;game_path.install();import passives\n" +
        "def run(k):\n cursed=k.startswith('curse:')\n" +
        " return dict(curses=[k[6:]] if cursed else [],challenge_level=0,character=0,artifacts=k.split('+') if k and not cursed else [])\n" +
        `print(json.dumps({k:passives.script(run(k),telemetry=False) for k in ${JSON.stringify(KEYS)}}))`,
    ],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 },
  ),
);
const duel = await new MobileDuel([
  ...cards,
  ...json("assets/data/tokens.json"),
]).init([
  json("android/web/public/engine-data.json"),
  json("android/web/public/scripts.json"),
]);
const fill = (code) => Array.from({ length: 40 }, () => code);
const onField = (...codes) =>
  codes
    .map(
      (code) =>
        `Duel.MoveToField(Duel.CreateToken(0,${code}),0,0,LOCATION_MZONE,POS_FACEUP_ATTACK,true)`,
    )
    .join(" ");
const toHand = (...codes) =>
  codes
    .map((code) => `Duel.SendtoHand(Duel.CreateToken(0,${code}),0,REASON_RULE)`)
    .join(" ");

// Plays player 0's first turn: every Synchro Summon offered is made, every optional relic effect is used, and `plan` may
// answer a prompt first. Returns how many Synchro Summons were made.
function play(
  key,
  {
    setup = "",
    extra = [],
    deck = fill(KURIBOH),
    plan = () => null,
    turns = 1,
  },
) {
  const hook = `local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW) s:SetOperation(function(e) e:Reset() ${setup} end) Duel.RegisterEffect(s,0)`;
  duel.start(
    deck,
    fill(KURIBOH),
    START_LP,
    START_LP,
    5,
    5,
    extra,
    [],
    hook + "\n" + scripts[key],
  );
  let made = 0;
  let steps = 0;
  for (
    ;
    steps < 2000 && duel.pending && !duel.finished && duel.turn <= turns;
    steps++
  ) {
    const m = duel.pending;
    const own = plan(m);
    if (own) duel.respond(own);
    else if (m.type === M.SELECT_IDLECMD && m.player === 0) {
      const index = m.special_summons.findIndex((c) => c.location === L.EXTRA);
      if (index >= 0) made++;
      duel.respond(
        index >= 0
          ? {
              type: R.SELECT_IDLECMD,
              action: I.SELECT_SPECIAL_SUMMON,
              index,
            }
          : {
              type: R.SELECT_IDLECMD,
              action: m.to_ep ? I.TO_EP : I.TO_BP,
              index: null,
            },
      );
    } else if (m.type === M.SELECT_BATTLECMD)
      duel.respond({
        type: R.SELECT_BATTLECMD,
        action: m.to_m2 ? B.TO_M2 : B.TO_EP,
        index: null,
      });
    else if (m.type === M.SELECT_YESNO)
      duel.respond({ type: R.SELECT_YESNO, yes: true });
    else if (m.type === M.SELECT_UNSELECT_CARD)
      duel.respond({
        type: R.SELECT_UNSELECT_CARD,
        index: m.select_cards.length ? 0 : null,
      });
    else duel.respond(duel.auto());
  }
  expect(steps).toBeLessThan(2000); // no relic may loop
  expect(duel.errors.filter((x) => String(x).trim())).toEqual([]);
  return made;
}
const mine = (code, loc = L.MZONE) =>
  duel
    .query(0, loc)
    .filter(Boolean)
    .filter((c) => c.code === code);
const activate = (code) => (m) => {
  if (m.type !== M.SELECT_IDLECMD || m.player !== 0) return null;
  const index = m.activates.findIndex((c) => c.code === code);
  return index < 0
    ? null
    : { type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index };
};
const normalSummon = (code, most) => {
  let left = most;
  return (m) => {
    if (m.type !== M.SELECT_IDLECMD || m.player !== 0 || !left) return null;
    const index = m.summons.findIndex((c) => c.code === code);
    if (index < 0) return null;
    left--;
    return { type: R.SELECT_IDLECMD, action: I.SELECT_SUMMON, index };
  };
};
const MATERIALS_FOR_6 = onField(JUNK_SYNCHRON, SPEED_WARRIOR, SONIC_CHICK);

describe("Synchro era relics in the core", () => {
  it("Engine Revs: 100 ATK for each Synchro Summon, Beyond the Limit 150 and 1 card", () => {
    const after = (key) => {
      play(key, { setup: MATERIALS_FOR_6, extra: [GAIA_KNIGHT] });
      return [
        mine(GAIA_KNIGHT).map((c) => c.attack),
        duel.query(0, L.DECK).length, // the hand limit hides a drawn card
      ];
    };
    const [[plain], left] = after("");
    expect(plain).toBe(GAIA_ATTACK);
    expect(after("engine_revs")).toEqual([[GAIA_ATTACK + 100], left]);
    expect(after("beyond_the_limit")).toEqual([[GAIA_ATTACK + 150], left - 1]);
  });

  it("Free Gear: a Level 4 and a Level 3 Tuner become a Level 6 Synchro Summon, once per turn", () => {
    const made = (key) => {
      let used = 0;
      const gear = activate(BATTLE_OX);
      const count = play(key, {
        setup: onField(JUNK_SYNCHRON, BATTLE_OX),
        extra: [GAIA_KNIGHT],
        plan: (m) => {
          if (m.type === M.ANNOUNCE_NUMBER) {
            expect(m.options.map(Number)).toEqual([2, 3, 5, 6]);
            return { type: R.ANNOUNCE_NUMBER, value: 1 };
          }
          const move = gear(m);
          if (move) used++;
          return move;
        },
      });
      return [count, used];
    };
    expect(made("")).toEqual([0, 0]);
    expect(made("free_gear")).toEqual([1, 1]);
    expect(made("beyond_the_limit")).toEqual([1, 1]);
  });

  it("Green Light: 1 more Normal Summon after a Synchro Summon", () => {
    const summoned = (key) => {
      const summon = normalSummon(SPEED_WARRIOR, 5);
      let synchro = false;
      play(key, {
        setup: `${MATERIALS_FOR_6} ${toHand(SPEED_WARRIOR, SPEED_WARRIOR, SPEED_WARRIOR)}`,
        extra: [GAIA_KNIGHT],
        plan: (m) => {
          synchro ||= mine(GAIA_KNIGHT).length > 0;
          return synchro ? summon(m) : null;
        },
      });
      return mine(SPEED_WARRIOR).length;
    };
    expect(summoned("")).toBe(1);
    expect(summoned("green_light")).toBe(2);
  });

  it("Double Trail: 1 non-Tuner comes back; Perpetual Motor: every material does", () => {
    const back = (key) => {
      play(key, { setup: MATERIALS_FOR_6, extra: [GAIA_KNIGHT] });
      return [
        mine(JUNK_SYNCHRON).length,
        mine(SPEED_WARRIOR).length + mine(SONIC_CHICK).length,
      ];
    };
    expect(back("")).toEqual([0, 0]);
    expect(back("double_trail")).toEqual([0, 1]);
    expect(back("perpetual_motor")).toEqual([1, 2]);
  });

  it("Burning Exhaust: 50 damage per Level, Perpetual Motor 100", () => {
    const lp = (key) => {
      play(key, { setup: MATERIALS_FOR_6, extra: [GAIA_KNIGHT] });
      return duel.lp[1];
    };
    expect(lp("")).toBe(START_LP);
    expect(lp("burning_exhaust")).toBe(START_LP - 6 * 50);
    expect(lp("perpetual_motor")).toBe(START_LP - 6 * 100);
  });

  it("Souped-Up Engine: materials from the hand for 500 damage, Perpetual Motor without it", () => {
    const fromHand = (key) => {
      const made = play(key, {
        setup: toHand(JUNK_SYNCHRON, SPEED_WARRIOR),
        extra: [JUNK_WARRIOR],
      });
      return [made, duel.lp[0]];
    };
    expect(fromHand("")).toEqual([0, START_LP]);
    expect(fromHand("cursed_souped_up_engine")).toEqual([1, START_LP - 500]);
    expect(fromHand("perpetual_motor")).toEqual([1, START_LP]);
  });

  it("A hand full of low Level materials never freezes the search for them", () => {
    const started = Date.now();
    play("perpetual_motor", {
      setup: `${onField(JUNK_SYNCHRON)} ${toHand(...Array(5).fill(SONIC_CHICK), ...Array(4).fill(SPEED_WARRIOR), JUNK_SYNCHRON, JUNK_SYNCHRON)}`,
      extra: [STARDUST_DRAGON, GAIA_KNIGHT, NITRO_WARRIOR, JUNK_WARRIOR],
    });
    expect(Date.now() - started).toBeLessThan(10_000);
  });

  // The user, 2027-01-02: "not too broken". Both fused relics with a full Extra Deck must neither loop nor win at once.
  it("Both fused relics together: the first turn ends with the opponent still standing", () => {
    const made = play("beyond_the_limit+perpetual_motor", {
      setup: `${onField(JUNK_SYNCHRON, SPEED_WARRIOR)} ${toHand(JUNK_SYNCHRON, SPEED_WARRIOR, SONIC_CHICK)}`,
      extra: [...Array(6).fill(JUNK_WARRIOR), ...Array(6).fill(GAIA_KNIGHT)],
      deck: fill(SPEED_WARRIOR),
    });
    expect(made).toBeGreaterThan(1);
    expect(made).toBeLessThan(7);
    expect(duel.lp[1]).toBeGreaterThan(START_LP / 2);
  });
});

describe("Synchro era boss curses in the core", () => {
  it("Handbrake: 1 Synchro Summon per turn", () => {
    const made = (key) =>
      play(key, {
        setup: onField(
          JUNK_SYNCHRON,
          SPEED_WARRIOR,
          JUNK_SYNCHRON,
          SPEED_WARRIOR,
        ),
        extra: [JUNK_WARRIOR, JUNK_WARRIOR],
      });
    expect(made("")).toBe(2);
    expect(made("curse:handbrake")).toBe(1);
  });

  it("Head to Head: the opponent's Synchro Monsters gain 400 ATK, yours do not", () => {
    play("curse:head_to_head", {
      setup: [0, 1]
        .map(
          (p) =>
            `Duel.MoveToField(Duel.CreateToken(${p},${GAIA_KNIGHT}),${p},${p},LOCATION_MZONE,POS_FACEUP_ATTACK,true)`,
        )
        .join(" "),
    });
    expect(mine(GAIA_KNIGHT).map((c) => c.attack)).toEqual([GAIA_ATTACK]);
    expect(
      duel
        .query(1, L.MZONE)
        .filter(Boolean)
        .map((c) => c.attack),
    ).toEqual([GAIA_ATTACK + 400]);
  });
});
