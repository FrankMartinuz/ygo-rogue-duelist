// Publishes a private copy of the installable game on your own Cloudflare account, free plan: the game behind a
// password (hosting/gate.mjs) and the three online servers, which get no public address. See hosting/README.md.
//
//   node tools/publish_private.mjs                build and publish (also to update a published copy)
//   node tools/publish_private.mjs --prepare      build only, without touching Cloudflare
//   node tools/publish_private.mjs --built        publish the build --prepare made, without building again
//   node tools/publish_private.mjs --new-password <owner|friend>   replace one password and publish
//   node tools/publish_private.mjs --off          take the game off the web; cloud saves stay
//   node tools/publish_private.mjs --check        ask the published copy again for its files, without and with the password
//   node tools/publish_private.mjs --local        serve the prepared build on http://localhost:8790, servers included
//   node tools/publish_private.mjs --open         publish for everyone, without a password, at the address, and with the
//                                                 name, contact and repository, of android/web/src/core/edition.js;
//                                                 --prepare, --built, --off, --check and --local go with it
//   --site https://<name>.<subdomain>.workers.dev   the address, asked once and then remembered
//
// Order of a publication: servers (no address), then the gate with a test file only, checked from outside, then the
// game, checked again. If a file answers without the password, or a first publication fails, the public Worker is removed. Address and passwords live in the git-ignored
// local/private-site/.
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { AUDIO, ICONS } from "../hosting/icons.mjs";
import { EDITION } from "../android/web/src/core/edition.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  HOME = path.join(ROOT, "local/private-site"),
  OPEN = process.argv.includes("--open"),
  BUILD = path.join(HOME, OPEN ? "open-game" : "game"),
  PROBE = path.join(HOME, "probe"),
  SETTINGS = path.join(HOME, "settings.json");
const WRANGLER = "wrangler@4.177.0",
  LOCAL = "http://localhost:8790";
// Worker name of each server, its folder and the gate's binding for it.
const SERVERS = [
  { name: "sala-rooms", folder: "multiplayer/cloudflare", binding: "ROOMS" },
  { name: "sala-replays", folder: "multiplayer/replays", binding: "REPLAYS" },
  { name: "sala-stats", folder: "multiplayer/global-stats", binding: "STATS" },
];
// The open site's Worker. The private copy keeps its own, with the password, beside it; both use the same servers.
const OPEN_GATE = "sala-open";
// Limits on what visitors can store (multiplayer/shared/open-limits.mjs), sized for the free plan: 5 GB in all and
// 100,000 written rows a day. Cloud saves are spread over 16 objects, replays over 256.
const LIMITS = {
  "sala-rooms": {
    NEW_PER_DAY: "300",
    MAX_STORAGE_MB: "200",
    MAX_SAVE_KB: "2048",
    MAX_ROOMS: "300",
  },
  "sala-replays": { NEW_PER_DAY: "20", MAX_STORAGE_MB: "5", REPLAY_DAYS: "30" },
  // The original author's poll, which this edition doesn't run.
  "sala-stats": { SURVEY_150K_CLOSED: "true" },
};
// Files the checks ask for.
const FILES = [
  "/index.html",
  "/sw.js",
  "/manifest.webmanifest",
  "/multiplayer-config.json",
  "/live-version.json",
];
const args = process.argv.slice(2),
  has = (flag) => args.includes(flag),
  value = (flag) => (has(flag) ? args[args.indexOf(flag) + 1] : undefined);

const say = (text) => console.log("\n> " + text);
// Runs a command in the repository and stops the publication when it fails.
function run(command, list, { allowFailure = false, capture = false } = {}) {
  // Windows starts npx and python only through a shell, which needs paths with spaces quoted.
  const windows = process.platform === "win32";
  const result = spawnSync(
    command,
    windows ? list.map((x) => (/[\s&]/.test(x) ? `"${x}"` : x)) : list,
    {
      cwd: ROOT,
      shell: windows,
      encoding: "utf8",
      stdio: capture ? ["inherit", "pipe", "pipe"] : "inherit",
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    },
  );
  if (result.status !== 0 && !allowFailure)
    throw Error(
      `${command} ${list[0]} failed.\n${result.stdout || ""}${result.stderr || ""}`,
    );
  return result;
}
const wrangler = (list, options) =>
  run("npx", ["--yes", WRANGLER, ...list], options);

// Five groups of four characters without lookalikes: about 99 bits, far beyond guessing.
const newPassword = () => {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 5 }, () =>
    Array.from({ length: 4 }, () => letters[crypto.randomInt(31)]).join(""),
  ).join("-");
};
function settings() {
  const saved = settingsFile();
  return {
    ...saved,
    site: saved.site || "",
    owner: saved.owner || newPassword(),
    friend: saved.friend || newPassword(),
  };
}
const settingsFile = () =>
  fs.existsSync(SETTINGS) ? JSON.parse(fs.readFileSync(SETTINGS, "utf8")) : {};
function save(data) {
  fs.mkdirSync(HOME, { recursive: true });
  fs.writeFileSync(SETTINGS, JSON.stringify(data, null, 2), { mode: 0o600 });
}
async function address(data) {
  const ask = async () => {
    const reader = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const answer = await reader.question(
      "Site address (https://<name>.<subdomain>.workers.dev): ",
    );
    reader.close();
    return answer.trim();
  };
  const site = (value("--site") || data.site || (await ask())).replace(
    /\/+$/,
    "",
  );
  if (!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(site))
    throw Error("Not a workers.dev address: " + site);
  return site;
}

// The server's own wrangler.jsonc, changed for a private copy on the free plan: no official key, no daily meter (the
// plan has its own limit), no public address. Returns the written config's path.
function serverConfig({ name, folder }) {
  const text = fs
    .readFileSync(path.join(ROOT, folder, "wrangler.jsonc"), "utf8")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/,(\s*[}\]])/g, "$1");
  const config = JSON.parse(text);
  delete config.$schema;
  for (const key of ["BUILD_PUBLIC_KEY", "UNSIGNED_UNTIL", "DAILY_REQUEST_CAP"])
    delete config.vars[key];
  config.durable_objects.bindings = config.durable_objects.bindings.filter(
    (binding) => binding.name !== "METER",
  );
  // An entry with the Worker and its storage classes only: the runtime refuses a module that also exports constants.
  const classes = config.migrations.flatMap((step) => step.new_sqlite_classes),
    source = path
      .relative(path.join(HOME, name), path.join(ROOT, folder, config.main))
      .replaceAll("\\", "/"),
    entry = path.join(HOME, name, "entry.mjs");
  fs.mkdirSync(path.dirname(entry), { recursive: true });
  fs.writeFileSync(
    entry,
    `export { default, ${classes.join(", ")} } from "${source}";\n`,
  );
  // The limits stay on while an open site uses these servers, also when the private copy is published after it.
  const open = OPEN || settingsFile().opened;
  Object.assign(
    config.vars,
    open ? LIMITS[name] : name === "sala-stats" ? LIMITS[name] : {},
  );
  return write(name, {
    ...config,
    name,
    main: entry,
    workers_dev: false,
    preview_urls: false,
  });
}
// The build's videos, named one by one because their folders hold pictures too.
const videos = (directory) =>
  fs.existsSync(directory)
    ? fs
        .readdirSync(directory, { recursive: true })
        .map((file) => "/" + file.replaceAll("\\", "/"))
        .filter((file) => /\.(mp4|webm)$/.test(file))
    : [];
// The open site: Cloudflare answers the files itself, which is free and has no daily limit; the Worker gets the rest.
const openConfig = (directory, local = false) =>
  write(OPEN_GATE, {
    name: OPEN_GATE,
    main: path.join(ROOT, "hosting/gate.mjs"),
    compatibility_date: "2026-09-25",
    workers_dev: false,
    preview_urls: false,
    observability: { enabled: false },
    vars: { OPEN: "true" },
    ...(local
      ? {}
      : {
          routes: [
            { pattern: new URL(EDITION.site).hostname, custom_domain: true },
          ],
        }),
    ratelimits: [
      {
        name: "LIMITER",
        namespace_id: "1001",
        simple: { limit: 240, period: 60 },
      },
    ],
    assets: {
      directory,
      binding: "ASSETS",
      run_worker_first: ["/online/*", ...AUDIO, ...videos(directory)],
      html_handling: "none",
      not_found_handling: "none",
    },
    services: SERVERS.map((server) => ({
      binding: server.binding,
      service: server.name,
    })),
  });
const gateConfig = (name, directory) =>
  write(name, {
    name,
    main: path.join(ROOT, "hosting/gate.mjs"),
    compatibility_date: "2026-09-25",
    workers_dev: true,
    preview_urls: false,
    observability: { enabled: false },
    assets: {
      directory,
      binding: "ASSETS",
      // Every request meets the password first; without this, files would be answered directly.
      run_worker_first: true,
      html_handling: "none",
      not_found_handling: "none",
    },
    services: SERVERS.map((server) => ({
      binding: server.binding,
      service: server.name,
    })),
  });
function write(name, config) {
  fs.mkdirSync(PROBE, { recursive: true });
  const file = path.join(HOME, name, "wrangler.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(config, null, 2));
  return file;
}

function build(site) {
  say("Building the game");
  const python = process.env.PYTHON || "python";
  run(python, ["-B", "tools/build_android.py", "--sync-only"]);
  for (const old of [BUILD, BUILD + ".zip", BUILD + "-build.json"])
    fs.rmSync(old, { recursive: true, force: true });
  const list = ["-B", "tools/build_pwa.py", "--output", BUILD, "--site", site];
  if (OPEN) list.push("--open");
  run(python, list);
  fs.rmSync(BUILD + ".zip", { force: true });
}

// Asks `site` for each path without a password, with a wrong one and with the right one. Returns what is wrong.
async function problems(site, password, paths, open = []) {
  const wrong = [],
    get = (url, headers = {}) =>
      fetch(site + url, { redirect: "manual", headers });
  const signIn = (text) =>
    fetch(site + "/login", {
      method: "POST",
      redirect: "manual",
      body: new URLSearchParams({ password: text }),
    });
  const closed = [...paths, "/", "/online/rooms/health", "/online/stats/"];
  for (const url of closed)
    for (const headers of [
      {},
      { Accept: "text/html" },
      { Cookie: `__Host-seat=9999999999.${"0".repeat(64)}` },
    ]) {
      const { status } = await get(url, headers);
      if (status !== 401) wrong.push(`${url} without a password: ${status}`);
    }
  for (const url of open) {
    const { status } = await get(url);
    if (status !== 200) wrong.push(`${url}, the app's icon: ${status}`);
  }
  const refused = await signIn("wrong-password-for-a-test");
  if (refused.status !== 401 || refused.headers.get("set-cookie"))
    wrong.push("a wrong password is not refused");
  const entered = await signIn(password),
    cookie = (entered.headers.get("set-cookie") || "").split(";")[0];
  if (entered.status !== 303 || !cookie)
    wrong.push("the right password does not work: " + entered.status);
  for (const url of [...paths, "/online/rooms/health"]) {
    const { status } = await get(url, { Cookie: cookie });
    if (status !== 200) wrong.push(`${url} with the password: ${status}`);
  }
  return wrong;
}
// A new address and new secrets take a little while to reach every server.
async function check(site, password, paths, open) {
  let wrong = [];
  for (let attempt = 0; attempt < 12; attempt++) {
    wrong = await problems(site, password, paths, open).catch((error) => [
      String(error.cause?.message || error.message),
    ]);
    if (!wrong.length) return;
    await new Promise((resolve) => setTimeout(resolve, 10000));
  }
  throw Object.assign(
    Error("Checks from outside failed:\n  " + wrong.join("\n  ")),
    { open: wrong.some((line) => line.includes("without a password")) },
  );
}

async function publish(data) {
  const gate = new URL(data.site).hostname.split(".")[0];
  say("Cloudflare account");
  const who = wrangler(["whoami"], { allowFailure: true, capture: true });
  if (who.status !== 0 || /not authenticated/i.test(who.stdout + who.stderr))
    wrangler(["login"]);
  say("Online servers (without a public address)");
  for (const server of SERVERS)
    wrangler(["deploy", "--config", serverConfig(server)]);

  const secrets = path.join(HOME, "secrets.json"),
    deploy = (directory) => {
      fs.writeFileSync(
        secrets,
        JSON.stringify({
          ACCESS_PASSWORD: data.owner,
          FRIEND_PASSWORD: data.friend,
        }),
        { mode: 0o600 },
      );
      try {
        wrangler([
          "deploy",
          "--config",
          gateConfig(gate, directory),
          "--secrets-file",
          secrets,
        ]);
      } finally {
        fs.rmSync(secrets, { force: true });
      }
    };
  try {
    if (!data.published) {
      say("Password gate, with a test file only");
      fs.writeFileSync(path.join(PROBE, "probe.txt"), "ok");
      deploy(PROBE);
      await check(data.site, data.owner, ["/probe.txt"]);
      console.log("The gate refuses everything without the password.");
    }
    say("The game");
    deploy(BUILD);
    await check(data.site, data.owner, FILES, ICONS);
    await check(data.site, data.friend, ["/index.html"]);
  } catch (error) {
    // An update that failed for another reason leaves the protected copy as it is.
    if (data.published && !error.open) throw error;
    say("Something is wrong: removing the public Worker");
    const config = gateConfig(gate, PROBE);
    wrangler(["delete", "--config", config, "--force"], { allowFailure: true });
    save({ ...data, published: false });
    throw error;
  }
  save({ ...data, published: true });
  say("Published and checked from outside: " + data.site);
  console.log("Your password:       " + data.owner);
  console.log("Friend's password:   " + data.friend);
  console.log("Both are kept in " + SETTINGS);
}

// What an open site still lacks.
function missing({ name, site, contact, repository }) {
  const wrong = [];
  if (!name) wrong.push("name");
  if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(site)) wrong.push("site");
  if (!/^(https:\/\/\S+|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(contact))
    wrong.push("contact");
  if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(repository))
    wrong.push("repository");
  return wrong;
}
async function openProblems(site) {
  const wrong = [],
    expect = async (what, status, url, options) => {
      const answer = await fetch(site + url, options);
      if (answer.status !== status) wrong.push(`${what}: ${answer.status}`);
    };
  for (const url of ["/", ...FILES, ...ICONS]) await expect(url, 200, url);
  await expect("servers", 200, "/online/rooms/health");
  await expect("byte ranges", 206, "/assets/duel-spiral.mp4", {
    headers: { Range: "bytes=0-9" },
  });
  await expect("a post from another site is let in", 403, "/online/stats/", {
    method: "POST",
    headers: { Origin: "https://example.com" },
  });
  return wrong;
}
async function checkOpen(site) {
  let wrong = [];
  for (let attempt = 0; attempt < 12; attempt++) {
    wrong = await openProblems(site).catch((error) => [
      String(error.cause?.message || error.message),
    ]);
    if (!wrong.length) return;
    await new Promise((resolve) => setTimeout(resolve, 10000));
  }
  throw Error("Checks from outside failed:\n  " + wrong.join("\n  "));
}
async function openSite() {
  if (has("--local")) {
    if (!has("--built")) build(LOCAL);
    const configs = [openConfig(BUILD, true), ...SERVERS.map(serverConfig)];
    const list = configs.flatMap((config) => ["--config", config]);
    wrangler(["dev", ...list, "--port", "8790"]);
    return;
  }
  const wrong = missing(EDITION);
  if (wrong.length)
    throw Error(
      `Before opening the site, fill in android/web/src/core/edition.js: ${wrong.join(", ")}.`,
    );
  if (has("--check")) return checkOpen(EDITION.site);
  if (has("--off")) {
    wrangler(["delete", "--config", openConfig(PROBE), "--force"]);
    save({ ...settings(), opened: false });
    return;
  }
  const address = path.join(BUILD, "multiplayer-config.json"),
    ready =
      has("--built") &&
      fs.existsSync(address) &&
      fs.readFileSync(address, "utf8").includes(EDITION.site + "/");
  if (!ready) build(EDITION.site);
  // The page links the code of this very commit, which must be there for anyone to read.
  const local = run("git", ["status", "--porcelain", "android", "game"], {
    capture: true,
    allowFailure: true,
  }).stdout.trim();
  if (local)
    console.log(
      "Some files differ from the last commit (the build rewrites a few). Commit and push your own changes before publishing.",
    );
  if (has("--prepare")) return;
  const who = wrangler(["whoami"], { allowFailure: true, capture: true });
  if (who.status !== 0 || /not authenticated/i.test(who.stdout + who.stderr))
    wrangler(["login"]);
  say("Online servers, with the limits for an open site");
  save({ ...settings(), opened: true });
  for (const server of SERVERS)
    wrangler(["deploy", "--config", serverConfig(server)]);
  say("The game, for everyone");
  wrangler(["deploy", "--config", openConfig(BUILD)]);
  await checkOpen(EDITION.site);
  say("Open to everyone and checked from outside: " + EDITION.site);
}

async function main() {
  if (OPEN) return openSite();
  const data = settings();
  data.published = !!data.published;
  if (has("--local")) {
    save(data);
    build(LOCAL);
    const vars = path.join(HOME, "sala", ".dev.vars"),
      configs = [gateConfig("sala", BUILD), ...SERVERS.map(serverConfig)];
    fs.writeFileSync(vars, `ACCESS_PASSWORD=${data.owner}\n`, { mode: 0o600 });
    console.log(`Password on ${LOCAL}: ${data.owner}`);
    const list = configs.flatMap((config) => ["--config", config]);
    wrangler(["dev", ...list, "--port", "8790"]);
    return;
  }
  if (has("--check")) {
    await check(value("--site") || data.site, data.owner, FILES, ICONS);
    console.log("Closed without the password, open with it.");
    return;
  }
  data.site = await address(data);
  if (has("--off")) {
    const gate = new URL(data.site).hostname.split(".")[0];
    wrangler(["delete", "--config", gateConfig(gate, PROBE), "--force"]);
    save({ ...data, published: false });
    return;
  }
  const replace = value("--new-password");
  if (has("--new-password")) {
    if (!["owner", "friend"].includes(replace))
      throw Error("--new-password needs owner or friend");
    data[replace] = newPassword();
  }
  save(data);
  const ready =
    (has("--built") || replace) &&
    fs.existsSync(path.join(BUILD, "multiplayer-config.json")) &&
    fs
      .readFileSync(path.join(BUILD, "multiplayer-config.json"), "utf8")
      .includes(data.site + "/");
  if (!ready) build(data.site);
  if (!has("--prepare")) await publish(data);
}

// Ends the process itself: on Windows, connections left open by the checks kept it running.
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n" + (error.message || error));
    process.exit(1);
  });
