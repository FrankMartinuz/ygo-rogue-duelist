// Every request to this build's online servers carries its build ID and signature (b, s), which the official servers
// check (multiplayer/shared/official-build.mjs, 2026-11-24). Done here once for fetch and WebSocket, so no caller can
// forget it; requests to any other host are untouched. Query parameters keep the requests "simple" for CORS (a custom
// header would add a preflight request to each call). Import this module before anything that goes online.
import { officialBuild, servers } from "../generated/official-build.js";
export { servers };

// Host and path, because a private copy (hosting/gate.mjs) keeps its servers under the game's own address.
const bases = Object.values(servers).map((url) => {
  const { host, pathname } = new URL(url);
  return host + pathname.replace(/\/?$/, "/");
});
// Returns the URL with the build id and signature added, or null when it is not one of this build's servers (or is not https/wss).
export function signedURL(url) {
  let target;
  try {
    target = new URL(String(url), globalThis.location?.href);
  } catch {
    return null;
  }
  const address = target.host + target.pathname;
  if (
    !bases.some((base) => address.startsWith(base)) ||
    !/^(https|wss):$/.test(target.protocol)
  )
    return null;
  if (!target.searchParams.has("b")) {
    target.searchParams.set("b", officialBuild.id);
    target.searchParams.set("s", officialBuild.sig);
  }
  return target.href;
}

// The original author's servers for replays, reports and statistics. This edition sends them nothing: a copy built without
// servers of its own (localhost) finds them offline instead.
const AUTHOR_SERVERS =
  /^ygo-rogue-(replays|stats)\.hadow--un--esktop\.workers\.dev$/;
export function authorServer(url) {
  try {
    return AUTHOR_SERVERS.test(new URL(String(url?.url ?? url)).hostname);
  } catch {
    return false;
  }
}

// Wraps fetch once (signedBuild marks the wrapper so a second import does not wrap twice). A failure while signing falls back to the plain request.
if (typeof globalThis.fetch === "function" && !globalThis.fetch.signedBuild) {
  const nativeFetch = globalThis.fetch;
  const signedFetch = function (input, init) {
    if (authorServer(input))
      return Promise.reject(TypeError("This copy has no server for this."));
    try {
      if (typeof input === "string" || input instanceof URL) {
        const url = signedURL(input);
        if (url) input = url;
      } else if (typeof Request !== "undefined" && input instanceof Request) {
        const url = signedURL(input.url);
        if (url) input = new Request(url, input);
      }
    } catch {}
    return nativeFetch.call(this, input, init);
  };
  signedFetch.signedBuild = true;
  globalThis.fetch = signedFetch;
}
// Same for WebSocket; the constants and prototype are copied so code that checks WebSocket.OPEN or instanceof still works.
if (
  typeof globalThis.WebSocket === "function" &&
  !globalThis.WebSocket.signedBuild
) {
  const NativeSocket = globalThis.WebSocket;
  const SignedSocket = function (url, protocols) {
    const signed = signedURL(url) || url;
    return protocols === undefined
      ? new NativeSocket(signed)
      : new NativeSocket(signed, protocols);
  };
  SignedSocket.prototype = NativeSocket.prototype;
  for (const name of ["CONNECTING", "OPEN", "CLOSING", "CLOSED"])
    SignedSocket[name] = NativeSocket[name];
  SignedSocket.signedBuild = true;
  globalThis.WebSocket = SignedSocket;
}
