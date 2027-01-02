// What an open site adds: the notices, reports on GitHub, the gate without a password and the servers' limits.
import fs from "node:fs";
import { expect, test } from "vitest";
import gate from "../../hosting/gate.mjs";
import { firstNotice, legalMarkup } from "../../android/web/src/core/legal.js";
import { EDITION, ORIGINAL } from "../../android/web/src/core/edition.js";
import { authorServer } from "../../android/web/src/core/servers.js";
import {
  deviceSummary,
  githubReportURL,
} from "../../android/web/src/replays/github-report.js";
import { acceptsNew } from "../../multiplayer/shared/open-limits.mjs";
import { Registry } from "../../multiplayer/cloudflare/registry.mjs";
import { ReplayBucket } from "../../multiplayer/replays/worker.mjs";

const SITE = "https://game.example.com",
  REPOSITORY = "https://github.com/someone/a-game";
const edition = {
  name: "A <game>",
  contact: "rights@example.com",
  repository: REPOSITORY,
};
function memory() {
  const rows = new Map(),
    state = { rows, alarm: null, sql: { databaseSize: 0 } };
  return Object.assign(state, {
    get: async (key) => rows.get(key),
    put: async (key, value) => void rows.set(key, value),
    delete: async (key) => rows.delete(key),
    list: async () => new Map(rows),
    getAlarm: async () => state.alarm,
    setAlarm: async (time) => void (state.alarm = time),
  });
}

test("the notices name the owners, the author, the contact and the source", () => {
  for (const [language, words] of [
    ["it", "amatoriale"],
    ["de", "amateur"],
  ]) {
    const html = legalMarkup(language, edition, { open: true, commit: "abc" });
    for (const part of [
      words,
      "Konami",
      ORIGINAL.author,
      "mailto:rights@example.com",
      REPOSITORY + "/tree/abc",
      "AGPL-3.0",
      "A &lt;game&gt;",
      "YGOPRODeck",
    ])
      expect(html).toContain(part);
  }
  expect(legalMarkup("en", { name: "x" }, {})).not.toMatch(/undefined|href=""/);
});

test("the first opening and the page itself carry this edition's name", () => {
  for (const language of ["it", "ja"])
    expect(firstNotice(language).body).toMatch(
      new RegExp(`${EDITION.name}[^]*Konami`),
    );
  const page = fs.readFileSync("android/web/index.html", "utf8");
  expect(page).toContain(`<title>${EDITION.name}</title>`);
  expect(page).toContain("not affiliated with Konami");
});

test("a report opens a filled-in issue in the edition's repository", () => {
  const url = new URL(
    githubReportURL(
      { kind: "Bug", text: "It stops\nhere", version: "1", device: "d" },
      REPOSITORY,
    ),
  );
  expect(url.href.startsWith(REPOSITORY + "/issues/new?")).toBe(true);
  expect(url.searchParams.get("title")).toBe("[Bug] It stops");
  expect(url.searchParams.get("body")).toBe(
    "It stops\nhere\n\n---\nVersion: 1\nDevice: d",
  );
  const long = githubReportURL({ text: "遊".repeat(2000) }, REPOSITORY);
  expect(long.length).toBeLessThanOrEqual(7000);
  expect(githubReportURL({ text: "x" }, "")).toBe("");
  const phone = {
    navigator: {
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
      standalone: true,
    },
    innerWidth: 390,
    innerHeight: 844,
  };
  expect(deviceSummary(phone)).toBe(
    "iPhone 18.5, Safari/18.5, 390x844, installed app",
  );
});

test("nothing is sent to the original author's replay and statistics servers", async () => {
  const replays = "https://ygo-rogue-replays.hadow--un--esktop.workers.dev/v1/";
  expect(authorServer(replays)).toBe(true);
  expect(authorServer(SITE + "/online/replays")).toBe(false);
  await expect(fetch(replays, { method: "POST" })).rejects.toThrow(
    "no server for this",
  );
});

test("an open gate needs no password, but posts must come from its own pages", async () => {
  let allowed = true;
  const env = {
    OPEN: "true",
    ASSETS: { fetch: async () => new Response("0123456789") },
    STATS: { fetch: async () => new Response("ok") },
    LIMITER: { limit: async () => ({ success: allowed }) },
  };
  const ask = async (path, options) =>
    (await gate.fetch(new Request(SITE + path, options), env)).status;
  const post = (headers) => ({ method: "POST", body: "{}", headers });
  expect(await ask("/")).toBe(200);
  expect(await ask("/sound/a.mp3", { headers: { Range: "bytes=0-3" } })).toBe(
    206,
  );
  expect(await ask("/online/stats/")).toBe(200);
  expect(await ask("/online/stats/", post({}))).toBe(403);
  expect(await ask("/online/stats/", post({ Origin: "null" }))).toBe(403);
  expect(await ask("/online/stats/", post({ Origin: SITE }))).toBe(200);
  allowed = false;
  expect(await ask("/online/stats/")).toBe(429);
});

test("new things a day and stored megabytes have a limit, only when set", async () => {
  const storage = memory(),
    env = { NEW_PER_DAY: "2", MAX_STORAGE_MB: "1" };
  const now = 86400000 * 5;
  expect(await acceptsNew(storage, env, now)).toBe(true);
  expect(await acceptsNew(storage, env, now)).toBe(true);
  expect(await acceptsNew(storage, env, now)).toBe(false);
  expect(await acceptsNew(storage, {}, now)).toBe(true);
  expect(await acceptsNew(storage, env, now + 86400000)).toBe(true);
  storage.sql.databaseSize = 2 * 1048576;
  expect(await acceptsNew(storage, env, now + 2 * 86400000)).toBe(false);
});

test("rooms stop at MAX_ROOMS", async () => {
  const registry = new Registry({ maxRooms: 1 });
  registry.rooms.set("FULL", {});
  await expect(
    registry.request("create", { version: "x" }, "", "1.2.3.4"),
  ).rejects.toThrow("busy");
});

test("replays past REPLAY_DAYS are deleted by the alarm", async () => {
  const storage = memory(),
    bucket = new ReplayBucket({ storage }, { REPLAY_DAYS: "30" });
  const day = 86400000;
  storage.rows.set("old", { received: Date.now() - 31 * day });
  storage.rows.set("new", { received: Date.now() - day });
  await bucket.alarm();
  expect([...storage.rows.keys()]).toEqual(["new"]);
  expect(storage.alarm).toBeGreaterThan(Date.now());
});
