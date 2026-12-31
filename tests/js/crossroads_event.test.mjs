// The event lane of the opponent screen (android/web/src/campaign/crossroads-event.js).
import { expect, test } from "vitest";
import {
  EVENTS,
  crossroadsEvent,
  eventLane,
  eventPicks,
  toggleEventPick,
} from "../../android/web/src/campaign/crossroads-event.js";

const content = {
    curses: { frailty: ["Frailty", "Your monsters lose ATK."] },
    artifacts: { ankh: ["Diamond Ankh", 75, "Gain LP."] },
    artifactInfo: { ankh: { art: 1 } },
  },
  button = (label, action, extra) =>
    `<button data-do="${action}" ${extra}>${label}</button>`,
  tools = { button, cardName: (id) => `Card ${id}` },
  runWith = (event, more = {}) => ({
    loop: 0,
    round: 1,
    gold: 100,
    pool: [11, 12, 13, 14, 15, 16],
    crossroads: { at: "0:1", ...event },
    ...more,
  });

test("only the event of the current encounter shows", () => {
  expect(crossroadsEvent(runWith({ kind: "wager" }))).toBeTruthy();
  expect(crossroadsEvent(runWith({ kind: "wager" }, { round: 3 }))).toBeNull();
  expect(eventLane(content, { round: 1 }, tools)).toBe("");
});

test.each(Object.keys(EVENTS))("%s shows its cost and reward", (kind) => {
  const lane = eventLane(content, runWith({ kind, curse: "frailty" }), tools);
  expect(lane).toMatch(/event-cost[^]*event-gain/);
  expect(lane).toContain('data-do="crossroads-accept" >Accept');
});

test("an event the coins cannot pay says so", () => {
  const run = runWith({ kind: "rest" }, { gold: 49 });
  expect(eventLane(content, run, tools)).toContain("disabled>Not enough coins");
});

test("an accepted event shows what happened and cannot be taken again", () => {
  const run = runWith({ kind: "wager", result: { won: true } }),
    lane = eventLane(content, run, tools);
  expect(lane).toContain("you win 90 coins");
  expect(lane).not.toContain("<button");
});

// The window's buttons, as far as the picking reads them.
function pickWindow(count, choices) {
  const tally = {},
    confirm = { disabled: true },
    page = {
      dataset: { count },
      querySelectorAll: () => buttons.filter((x) => x.pressed === "true"),
      querySelector: (path) => (path === ".event-picked" ? tally : confirm),
    },
    buttons = choices.map((dataset) => ({
      dataset,
      pressed: "false",
      closest: () => page,
      getAttribute() {
        return this.pressed;
      },
      setAttribute(_, value) {
        this.pressed = value;
      },
      classList: { toggle() {} },
    }));
  return { page, buttons, confirm, tally };
}

test("five cards are picked by their place in the card pool, never six", () => {
  const { page, buttons, confirm, tally } = pickWindow(
    5,
    [0, 1, 2, 3, 4, 5].map((i) => ({ code: "89631139", eventPick: `${i}` })),
  );
  buttons.slice(0, 4).forEach(toggleEventPick);
  expect(confirm.disabled).toBe(true);
  buttons.slice(4).forEach(toggleEventPick);
  expect(confirm.disabled).toBe(false);
  expect(tally.textContent).toBe("5 / 5");
  expect(eventPicks(page)).toEqual([0, 1, 2, 3, 4]);
  toggleEventPick(buttons[0]);
  expect(confirm.disabled).toBe(true);
});

test("with one relic to give up, another tap moves the choice", () => {
  const { page, buttons } = pickWindow(1, [
    { eventPick: "ankh" },
    { eventPick: "coin_purse" },
  ]);
  buttons.forEach(toggleEventPick);
  expect(eventPicks(page)).toEqual(["coin_purse"]);
});
