// The totals of ranked play (user, 2027-01-01): what counts, the last 24 hours, and which ratings are believed.
import test from "node:test";
import assert from "node:assert/strict";
import { DraftRegistry } from "./collector.mjs";
import { adminRoute } from "./admin.mjs";
import {
  RANKED_KEY,
  countDuel,
  countSet,
  highestRating,
  rankedReport,
  rankedStats,
} from "./ranked-stats.mjs";

const MINUTE = 60 * 1000,
  HOUR = 60 * MINUTE;
const YUGI = { character: 0, elo: 1016 },
  KAIBA = { character: 1, elo: 984 };

async function registry(values = new Map()) {
  const storage = {
    list: async ({ prefix }) =>
      new Map([...values].filter(([key]) => key.startsWith(prefix))),
    get: async (key) => structuredClone(values.get(key)),
    put: async (key, value) => values.set(key, structuredClone(value)),
    delete: async (key) => values.delete(key),
    setAlarm: async () => {},
  };
  storage.transaction = (run) => run(storage);
  let ready;
  const draft = new DraftRegistry({
    storage,
    blockConcurrencyWhile: (run) => (ready = run()),
  });
  await ready;
  return draft;
}
const room = (more) => ({
  code: "ABCDE",
  quick: true,
  loop: true,
  phase: "duel",
  size: 2,
  game: 1,
  target: 2,
  score: [0, 0],
  players: ["p0", "p1"],
  games: [],
  ...more,
});
// Duels without the Draft Screen in between: only the counting is looked at.
async function table(more) {
  const draft = await registry();
  draft.data.players = {
    p0: { id: "secret-zero", name: "Anna", wins: 0, history: [], ...YUGI },
    p1: { id: "secret-one", name: "Ben", wins: 0, history: [], ...KAIBA },
  };
  draft.startPicking = (open) => (open.phase = "picking");
  return { draft, match: room(more) };
}
const nextDuel = (draft, match, winner) => {
  match.phase = "duel";
  draft.finishDuel(match, winner);
};

test("counts every duel, and the set once", async () => {
  const { draft, match } = await table();
  for (const winner of [0, 2, 1, 0]) nextDuel(draft, match, winner);
  const report = rankedReport(draft.ranked);
  assert.equal(match.phase, "decided");
  assert.equal(report.duels, 3);
  assert.equal(report.draws, 1);
  assert.equal(report.sets, 1);
  assert.equal(report.last24h, 4);
  assert.deepEqual(report.characters, {
    0: { duels: { won: 2, lost: 1 }, sets: { won: 1, lost: 0 } },
    1: { duels: { won: 1, lost: 2 }, sets: { won: 0, lost: 1 } },
  });
  // Duels played on after the set change no rating, and leaving then decides nothing.
  nextDuel(draft, match, 1);
  draft.finish(match, 0, "Left the match");
  assert.equal(draft.ranked.duels, 3);
  assert.equal(draft.ranked.sets, 1);
});

test("leaving loses the set, and the duel only while one is played", async () => {
  const during = await table();
  during.draft.finish(during.match, 0, "Left the match");
  assert.deepEqual(during.draft.ranked.characters[1], {
    duels: { won: 1, lost: 0 },
    sets: { won: 1, lost: 0 },
  });
  const between = await table({ phase: "picking" });
  between.draft.finish(between.match, 0, "Left the match");
  assert.equal(between.draft.ranked.duels, 0);
  assert.equal(between.draft.ranked.sets, 1);
  const before = await table({ phase: "drafting", game: 0 });
  before.draft.finish(before.match, 0, "Left the match");
  assert.equal(before.draft.ranked.sets, 0);
});

test("private rooms do not count", async () => {
  const { draft, match } = await table({ quick: undefined });
  nextDuel(draft, match, 0);
  nextDuel(draft, match, 0);
  assert.equal(rankedReport(draft.ranked).last24h, 0);
  assert.deepEqual(draft.ranked.characters, {});
});

test("the last 24 hours forget older duels", () => {
  const start = 1000 * HOUR,
    stats = rankedStats(null, start);
  countDuel(stats, [YUGI, KAIBA], 0, start);
  countDuel(stats, [YUGI, KAIBA], 0, start + 12 * HOUR);
  assert.equal(rankedReport(stats, start + 23 * HOUR).last24h, 2);
  assert.equal(rankedReport(stats, start + 24 * HOUR).last24h, 1);
  countDuel(stats, [YUGI, KAIBA], 1, start + 40 * HOUR);
  assert.equal(Object.keys(stats.blocks).length, 1);
  assert.equal(stats.duels, 3);
});

test("a rating far above every other one is not believed", () => {
  const stats = rankedStats();
  assert.equal(rankedReport(stats).rating.highest, null);
  for (const elo of [1000, 1180, 1400, 1650, 1900, 2000, 4000, 3990])
    countSet(stats, [{ character: 0, elo }, KAIBA], 0);
  const { highest, ignored } = rankedReport(stats).rating;
  assert.deepEqual([highest, ignored], [2000, [3990, 4000]]);
  assert.deepEqual(highestRating({ 1: 1290 }).highest, 1290);
  assert.deepEqual(highestRating({ 1: 1301 }).highest, null);
});

test("the average covers the last 1,000 duels without cheated ratings", () => {
  const stats = rankedStats();
  assert.equal(rankedReport(stats).rating.average, null);
  const pair = (one, other) => [
    { character: 0, elo: one },
    { character: 1, elo: other },
  ];
  countDuel(stats, pair(1300, 1300), 0);
  for (let i = 0; i < 999; i++) countDuel(stats, pair(1000, 1100), 0);
  assert.equal(rankedReport(stats).rating.average, 1050);
  countDuel(stats, pair(1000, 1100), 2); // the 1300s are now the 1,001st newest duel
  assert.equal(stats.recent.length, 1000);
  assert.deepEqual(stats.recent[0], [1000, 1100]);
  for (let i = 0; i < 500; i++) countDuel(stats, pair(4000, 1100), 0);
  countSet(stats, pair(4000, 1100), 0);
  const { average, duels } = rankedReport(stats).rating;
  assert.equal(average, Math.round((500 * 1000 + 1000 * 1100) / 1500));
  assert.equal(duels, 1000);
  assert.ok(JSON.stringify(stats).length < 20000); // one small row
});

test("saved without anything about the players", async () => {
  const values = new Map(),
    draft = await registry(values);
  await draft.persist();
  assert.equal(values.has(RANKED_KEY), false); // nothing played, nothing written
  draft.data.players = (await table()).draft.data.players;
  draft.startPicking = (open) => (open.phase = "picking");
  nextDuel(draft, room(), 0);
  await draft.persist();
  const saved = JSON.stringify(values.get(RANKED_KEY));
  assert.doesNotMatch(saved, /secret|Anna|Ben|ABCDE|p0|p1/);
  assert.equal((await registry(values)).ranked.duels, 1);
});

test("only the maintainer's token reads the totals", async () => {
  const draft = await registry(),
    ADMIN_TOKEN = "t".repeat(40),
    env = {
      ADMIN_TOKEN,
      DRAFT: { idFromName: (name) => name, get: () => draft },
    };
  const ask = (token) =>
    adminRoute(
      new Request("https://rooms/v3/admin", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ranked: true }),
      }),
      env,
    );
  assert.equal((await ask("wrong")).status, 401);
  const answer = await ask(ADMIN_TOKEN);
  assert.equal(answer.status, 200);
  assert.equal((await answer.json()).last24h, 0);
});
