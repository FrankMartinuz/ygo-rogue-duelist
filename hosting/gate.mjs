// The private site's only public Worker: it serves the installable game and passes /online/* to the three server
// Workers (rooms, replays, stats), which have no address of their own. Nothing but the sign-in form, which doesn't name
// the game, and the app's icon is answered without a password, and without the ACCESS_PASSWORD secret everything is
// refused. Deployed by tools/publish_private.mjs.
//
//   ACCESS_PASSWORD   secret, the owner's password (at least 16 characters)
//   OPEN              "true" on a site for everyone: no password. Cloudflare then answers the files itself, and only
//                     /online/* and the music (AUDIO in icons.mjs) come here; LIMITER caps /online/* per address
//   FRIEND_PASSWORD   secret, optional second password; changing one signs out only the devices that used it
import { ICONS } from "./icons.mjs";
import { rateLimited } from "../multiplayer/shared/official-build.mjs";

const COOKIE = "__Host-seat",
  // A browser keeps a cookie at most 400 days; it is renewed once it is a month old.
  LIFE = 400 * 86400,
  RENEW = 370 * 86400,
  MIN_PASSWORD = 16,
  // Sign-in tries per address per minute.
  TRIES = 10;
const SERVERS = { rooms: "ROOMS", replays: "REPLAYS", stats: "STATS" };
const encoder = new TextEncoder();
const PRIVATE = {
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "same-origin",
};

const passwords = (env) =>
  [env.ACCESS_PASSWORD, env.FRIEND_PASSWORD].filter(
    (text) => typeof text === "string" && text.length >= MIN_PASSWORD,
  );
const hmacKey = (password) =>
  crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
const hex = (buffer) =>
  Array.from(new Uint8Array(buffer), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
const bytes = (text) =>
  Uint8Array.from(text.match(/../g), (pair) => parseInt(pair, 16));
// The cookie is "<expiry in seconds>.<HMAC of it under the password>", so it holds no password and can't be made up.
async function ticket(password, now) {
  const expiry = String(now + LIFE);
  const mac = await crypto.subtle.sign(
    "HMAC",
    await hmacKey(password),
    encoder.encode("seat:" + expiry),
  );
  return `${COOKIE}=${expiry}.${hex(mac)}; Path=/; Max-Age=${LIFE}; Secure; HttpOnly; SameSite=Lax`;
}
// The password this request's cookie was made with and the seconds it has left, or null.
async function signedIn(request, env, now) {
  const match = new RegExp(
    `(?:^|;\\s*)${COOKIE}=(\\d{1,12})\\.([0-9a-f]{64})(?:;|$)`,
  ).exec(request.headers.get("Cookie") || "");
  if (!match || Number(match[1]) <= now) return null;
  for (const password of passwords(env))
    if (
      await crypto.subtle.verify(
        "HMAC",
        await hmacKey(password),
        bytes(match[2]),
        encoder.encode("seat:" + match[1]),
      )
    )
      return { password, left: Number(match[1]) - now };
  return null;
}
// Compares digests, so the time taken says nothing about the password.
async function samePassword(given, password) {
  const [a, b] = await Promise.all(
    [given, password].map((text) =>
      crypto.subtle.digest("SHA-256", encoder.encode(text)),
    ),
  );
  const x = new Uint8Array(a),
    y = new Uint8Array(b);
  let different = 0;
  for (let i = 0; i < x.length; i++) different |= x[i] ^ y[i];
  return !different;
}
const form = (status, message = "") =>
  new Response(
    `<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Accesso</title><link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-180.png"><meta name="apple-mobile-web-app-title" content="Rogue"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1c1e2b;color:#eef;font:16px system-ui}form{display:grid;gap:12px;width:min(320px,86vw)}input,button{font:inherit;padding:12px;border:0;border-radius:8px}button{background:#9fb4e8;color:#1c1e2b;font-weight:600}p{margin:0;min-height:1.4em}</style><form method="post" action="/login"><label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" required autofocus><button>Entra</button><p role="alert">${message}</p></form></html>`,
    {
      status,
      headers: {
        ...PRIVATE,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy":
          "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",
      },
    },
  );
// An open site's requests: no cookie, so a post or a socket must say it comes from the site's own pages.
async function openSite(request, env, url) {
  if (!url.pathname.startsWith("/online/")) return file(request, env, url);
  const reads = ["GET", "HEAD", "OPTIONS"].includes(request.method),
    socket = request.headers.get("Upgrade");
  if ((!reads || socket) && request.headers.get("Origin") !== url.origin)
    return refuse(403, "Forbidden");
  const { success } = await env.LIMITER.limit({ key: visitor(request) });
  return success
    ? online(request, env, url)
    : refuse(429, "Too many requests. Wait a minute.");
}
// One connection's address; an IPv6 connection has a whole /64 of them.
const visitor = (request) => {
  const address = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!address.includes(":")) return address;
  const [head, tail] = address.split("::"),
    start = head ? head.split(":") : [],
    end = tail ? tail.split(":") : [];
  const groups = address.includes("::")
    ? [...start, ...Array(8 - start.length - end.length).fill("0"), ...end]
    : start;
  return groups.slice(0, 4).join(":");
};
const refuse = (status, text) =>
  new Response(text, {
    status,
    headers: { ...PRIVATE, "Cache-Control": "no-store" },
  });

async function signIn(request, env, now) {
  if (rateLimited(request, TRIES))
    return form(429, "Troppi tentativi. Aspetta un minuto.");
  const text = await request.text();
  const given =
    text.length < 2000 ? new URLSearchParams(text).get("password") || "" : "";
  for (const password of passwords(env))
    if (await samePassword(given.trim(), password))
      return new Response(null, {
        status: 303,
        headers: {
          ...PRIVATE,
          Location: "/",
          "Cache-Control": "no-store",
          "Set-Cookie": await ticket(password, now),
        },
      });
  return form(401, "Password errata.");
}
// Passes /online/<server>/<path> to that server's Worker, without this site's cookie.
function online(request, env, url) {
  const [, , name, ...rest] = url.pathname.split("/");
  const server = Object.hasOwn(SERVERS, name) && env[SERVERS[name]];
  if (!server) return refuse(404, "Not found");
  const target = new URL("/" + rest.join("/") + url.search, `https://${name}`);
  const passed = new Request(target, request);
  passed.headers.delete("Cookie");
  return server.fetch(passed);
}
// Static files. Safari plays audio only from a server that answers byte ranges, which the file store does not.
async function file(request, env, url) {
  if (request.method !== "GET" && request.method !== "HEAD")
    return refuse(405, "Method not allowed");
  if (url.pathname === "/") url.pathname = "/index.html";
  const stored = await env.ASSETS.fetch(
    new Request(url, { method: request.method, headers: request.headers }),
  );
  const headers = new Headers(stored.headers);
  for (const [name, value] of Object.entries(PRIVATE)) headers.set(name, value);
  if (env.OPEN === "true") headers.delete("X-Robots-Tag");
  headers.set(
    "Cache-Control",
    url.pathname === "/live-version.json" ? "no-store" : "private, no-cache",
  );
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") || "");
  if (
    stored.status !== 200 ||
    request.method !== "GET" ||
    !range ||
    !(range[1] || range[2])
  )
    return new Response(stored.body, { status: stored.status, headers });
  const all = await stored.arrayBuffer(),
    size = all.byteLength;
  const start = range[1]
      ? Number(range[1])
      : Math.max(0, size - Number(range[2])),
    end =
      range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  headers.delete("Content-Length");
  if (start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  return new Response(all.slice(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request, env) {
    const open = env.OPEN === "true";
    if (!open && !passwords(env).length) return refuse(503, "Closed");
    const url = new URL(request.url),
      now = Math.floor(Date.now() / 1000);
    // Other sites can't act with this site's cookie: posts and sockets must come from its own pages.
    const origin = request.headers.get("Origin");
    if (origin && origin !== "null" && new URL(origin).host !== url.host)
      return refuse(403, "Forbidden");
    if (open) return openSite(request, env, url);
    if (url.pathname === "/login")
      return request.method === "POST" ? signIn(request, env, now) : form(200);
    if (ICONS.includes(url.pathname)) return file(request, env, url);
    const seat = await signedIn(request, env, now);
    if (!seat)
      return request.method === "GET" &&
        (request.headers.get("Accept") || "").includes("text/html")
        ? form(401)
        : refuse(401, "Sign in first");
    if (url.pathname.startsWith("/online/")) return online(request, env, url);
    const response = await file(request, env, url);
    if (seat.left < RENEW)
      response.headers.append("Set-Cookie", await ticket(seat.password, now));
    return response;
  },
};
