// Problem reports as a new issue in this edition's repository (core/edition.js), already filled in with the game version
// and the device. The player reads it on GitHub and sends it there; the game sends nothing. Used by the "Send a Flag"
// window (flag-window.js) in mobile.js. Without a repository the button is left out.
import { EDITION } from "../core/edition.js";

// GitHub refuses addresses past about 8,000 characters, and a letter outside ASCII takes 6 to 12 of them.
const MAX_URL = 7000;

// System, browser, screen and whether it runs as an installed app: what a bug usually depends on.
export function deviceSummary(view = globalThis) {
  const { userAgent = "", maxTouchPoints = 0 } = view.navigator || {};
  // An iPad says it is a Mac, but a Mac has no touch screen.
  const system = /iPhone|iPod/.test(userAgent)
      ? "iPhone"
      : /iPad/.test(userAgent) ||
          (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
        ? "iPad"
        : (/Android [\d.]+|Windows|Macintosh|CrOS|Linux/.exec(userAgent)?.[0] ??
          "Unknown system"),
    version = /(?:iPhone OS|CPU OS) ([\d_]+)/
      .exec(userAgent)?.[1]
      .replaceAll("_", "."),
    browser =
      /(?:Edg|OPR|Firefox|FxiOS|CriOS|SamsungBrowser)\/[\d.]+/.exec(
        userAgent,
      )?.[0] ??
      /Chrome\/[\d.]+/.exec(userAgent)?.[0] ??
      /Version\/[\d.]+(?=.*Safari)/
        .exec(userAgent)?.[0]
        .replace("Version", "Safari") ??
      "unknown browser",
    installed =
      view.matchMedia?.("(display-mode: standalone)").matches ||
      view.navigator?.standalone;
  return [
    version ? `${system} ${version}` : system,
    browser,
    `${view.innerWidth}x${view.innerHeight}`,
    installed ? "installed app" : "browser",
  ].join(", ");
}

// Address of the filled-in issue, or "" without a repository. replay: id of the replay already sent to the server.
export function githubReportURL(
  { kind = "", text = "", version = "", device = "", replay = "" },
  repository = EDITION.repository,
) {
  if (!repository) return "";
  const letters = Array.from(text.trim()),
    first = letters.join("").split("\n")[0];
  const build = (count) => {
    const cut = count < letters.length,
      body = [
        letters.slice(0, count).join("") + (cut ? "…" : ""),
        "",
        "---",
        `Version: ${version}`,
        `Device: ${device}`,
        ...(replay ? [`Replay: ${replay}`] : []),
      ].join("\n"),
      title = `${kind ? `[${kind}] ` : ""}${Array.from(first).slice(0, 70).join("")}`;
    return `${repository}/issues/new?${new URLSearchParams({ title, body })}`;
  };
  let count = letters.length,
    url = build(count);
  while (url.length > MAX_URL && count > 0) {
    count = Math.floor(count * 0.8);
    url = build(count);
  }
  return url;
}

// The button for the window; `report()` gives its content at the moment of the tap.
export const githubReportButton = (repository = EDITION.repository) =>
  repository
    ? `<a class="button flag-github" data-github-report target="_blank" rel="noopener noreferrer" href="${repository}/issues/new">Report on GitHub</a>`
    : "";
export function watchGithubReports(report, root = document) {
  for (const type of ["click", "auxclick"])
    root.addEventListener(
      type,
      (event) => {
        const button = event.target.closest?.("[data-github-report]");
        if (button) button.href = githubReportURL(report());
      },
      true,
    );
}
