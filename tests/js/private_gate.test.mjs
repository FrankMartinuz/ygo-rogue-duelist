// The private copy's gate (hosting/gate.mjs): nothing without a password, everything with it.
import { expect, test } from "vitest";
import gate from "../../hosting/gate.mjs";
import { ICONS } from "../../hosting/icons.mjs";

const SITE = "https://sala.example.workers.dev",
  OWNER = "owner-password-for-tests",
  FRIEND = "friend-password-for-tests";
const environment = (extra = {}) => ({
  ACCESS_PASSWORD: OWNER,
  FRIEND_PASSWORD: FRIEND,
  ASSETS: {
    fetch: async (request) =>
      new Response("file " + new URL(request.url).pathname),
  },
  ROOMS: {
    fetch: async (request) =>
      Response.json({
        url: request.url,
        cookie: request.headers.get("Cookie"),
      }),
  },
  ...extra,
});
const get = (path, headers = {}, env = environment()) =>
  gate.fetch(new Request(SITE + path, { headers }), env);
const signIn = (password, headers = {}) =>
  gate.fetch(
    new Request(SITE + "/login", {
      method: "POST",
      body: new URLSearchParams({ password }),
      headers,
    }),
    environment(),
  );
const cookieOf = (response) => response.headers.get("Set-Cookie").split(";")[0];

test("refuses files and servers without a valid cookie", async () => {
  for (const path of ["/", "/index.html", "/sw.js", "/online/rooms/health"])
    for (const Cookie of ["", `__Host-seat=9999999999.${"0".repeat(64)}`]) {
      const response = await get(path, { Cookie });
      expect(response.status).toBe(401);
      expect(await response.text()).not.toContain("file");
    }
});

test("gives the app's icon, and only that, to a phone without the cookie", async () => {
  for (const path of ICONS) {
    expect(await (await get(path)).text()).toBe("file " + path);
    expect(
      (
        await get(
          path,
          {},
          environment({ ACCESS_PASSWORD: "", FRIEND_PASSWORD: "" }),
        )
      ).status,
    ).toBe(503);
  }
  for (const path of [
    "/icon.png",
    "/textures/AppIcon.png",
    "/icon-180.png/../index.html",
    "/icon-180.png%2f..%2findex.html",
  ])
    expect((await get(path)).status).toBe(401);
  expect(await (await get("/", { Accept: "text/html" })).text()).toContain(
    'rel="apple-touch-icon" href="/icon-180.png"',
  );
});

test("stays closed without a password secret or with a short one", async () => {
  for (const ACCESS_PASSWORD of [undefined, "", "short"])
    expect(
      (
        await get(
          "/login",
          {},
          environment({ ACCESS_PASSWORD, FRIEND_PASSWORD: undefined }),
        )
      ).status,
    ).toBe(503);
});

test("a wrong password or another site's form gets no cookie", async () => {
  const wrong = await signIn("nope");
  expect([wrong.status, wrong.headers.get("Set-Cookie")]).toEqual([401, null]);
  expect((await signIn(OWNER, { Origin: "https://other.test" })).status).toBe(
    403,
  );
});

test("the right password opens files and servers, which never see the cookie", async () => {
  const Cookie = cookieOf(await signIn(OWNER));
  expect(await (await get("/", { Cookie })).text()).toBe("file /index.html");
  const passed = await get("/online/rooms/backup/load?b=1", { Cookie });
  expect(await passed.json()).toEqual({
    url: "https://rooms/backup/load?b=1",
    cookie: null,
  });
});

test("replacing one password signs out only its own devices", async () => {
  const owner = cookieOf(await signIn(OWNER)),
    friend = cookieOf(await signIn(FRIEND)),
    env = environment({ FRIEND_PASSWORD: "a-new-friend-password" });
  expect((await get("/", { Cookie: owner }, env)).status).toBe(200);
  expect((await get("/", { Cookie: friend }, env)).status).toBe(401);
});

test("answers byte ranges, which Safari needs for audio", async () => {
  const Cookie = cookieOf(await signIn(OWNER));
  const part = await get("/a.mp3", { Cookie, Range: "bytes=0-3" });
  expect([
    part.status,
    part.headers.get("Content-Range"),
    await part.text(),
  ]).toEqual([206, "bytes 0-3/11", "file"]);
});
