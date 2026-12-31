// The answers in the card panel, the log's tabs and the scene after a won duel (mockups of 2026-12-31).
import { describe, expect, it } from "vitest";
import {
  battleForecast,
  chainListMarkup,
} from "../../android/web/src/duel/panel-prompt.js";
import { duelLogMarkup } from "../../android/web/src/duel/duel-log-ui.js";
import { damageDone } from "../../android/web/src/duel/win-scene.js";

describe("what an attack leads to", () => {
  it("compares ATK with ATK, or with the DEF of a defending monster", () => {
    const target = { attack: 1600, defense: 2600 };
    expect(battleForecast(2500, target)).toEqual({
      kind: "win",
      damage: 900,
      to: 1,
    });
    expect(battleForecast(2500, { ...target, defending: true })).toEqual({
      kind: "lose",
      damage: 100,
      to: 0,
    });
    expect(battleForecast(1600, target).kind).toBe("even");
  });
  it("costs a defender's owner no LP and says nothing about a face-down card", () => {
    expect(
      battleForecast(2500, { attack: 0, defense: 100, defending: true }).damage,
    ).toBe(0);
    expect(
      battleForecast(2500, { attack: 0, defense: 100, hidden: true }),
    ).toEqual({ kind: "unknown", damage: 0, to: null });
  });
});

it("lists the chain with the link that resolves first on top", () => {
  const link = (n, mine) => ({
    link: n,
    name: `Card ${n}`,
    image: "",
    mine,
    code: n,
  });
  const html = chainListMarkup([link(1, false), link(2, true)]);
  expect(html.indexOf("Card 2")).toBeLessThan(html.indexOf("Card 1"));
});

it("sorts the log's lines under the tabs", () => {
  const kinds = [
    ...duelLogMarkup(
      [
        "Opponent loses 300 LP · Kuriboh attacks directly",
        "You attack directly with Kuriboh.",
        "You activate Ookazi.",
        "You draw 1 card.",
      ],
      [],
    ).matchAll(/data-kind="(\w+)"/g),
  ].map((match) => match[1]);
  expect(kinds).toEqual(["lp", "attack", "effect", "other"]);
});

it("adds up what the opponent lost", () => {
  expect(
    damageDone([
      "Opponent loses 1,900 LP · Battle: A against B",
      "You lose 500 LP",
      "Opponent loses 600 LP",
    ]),
  ).toEqual({ total: 2500, biggest: 1900 });
});
