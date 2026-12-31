// A tap on the board hurries the duel's animations (android/web/src/duel/hurry.js).
import { afterEach, describe, expect, it } from "vitest";
import {
  endHurry,
  HURRY_RATE,
  hurryRate,
  startHurry,
} from "../../android/web/src/duel/hurry.js";

const wait = (remaining, timer) => ({
  remaining,
  timer,
  started: 0,
  stop() {
    this.timer = null;
  },
  start() {
    this.timer = 1;
    this.started++;
  },
});
const animation = (iterations) => ({
  playbackRate: 1,
  effect: { getTiming: () => ({ iterations }) },
});
afterEach(endHurry);

describe("hurrying the duel", () => {
  it("shortens running waits, and leaves paused ones paused", () => {
    const running = wait(300, 7),
      paused = wait(600, null);
    expect(startHurry([running, paused], [])).toBe(true);
    expect(running).toMatchObject({ remaining: 300 / HURRY_RATE, started: 1 });
    expect(paused).toMatchObject({ remaining: 600 / HURRY_RATE, timer: null });
  });
  it("speeds up one-shot animations only", () => {
    const once = animation(1),
      endless = animation(Infinity);
    startHurry([], [once, endless]);
    expect(once.playbackRate).toBe(HURRY_RATE);
    expect(endless.playbackRate).toBe(1);
  });
  it("does not add up over several taps, and ends", () => {
    const once = animation(1);
    startHurry([], [once]);
    expect(startHurry([], [once])).toBe(false);
    expect(once.playbackRate).toBe(HURRY_RATE);
    endHurry();
    expect(hurryRate()).toBe(1);
  });
});
