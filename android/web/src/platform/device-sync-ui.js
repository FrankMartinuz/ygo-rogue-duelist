// The Link devices window (Settings › Devices & App): one tab for each of the two devices (make a code, type
// one), then what is shared as two short lists (mockup 47, user, 2026-12-31). Imported by mobile.js; the work behind the buttons is device-sync.js.
import { translateWith } from "../cards/card-links.js";
import { copyText } from "../core/secret-code.js";
import { SETTINGS_ICONS } from "../ui/settings-desk.js";
import { openTab, tabsMarkup } from "../ui/window-tabs.js";

// What progress_sync.py merges, and what it leaves alone.
const SHARED = [
  "Characters and achievements",
  "Card sleeves and challenge levels",
];
const SHARED_BETTING = "Shadow Betting (most progress wins)";
const OWN = [
  "Your current run and its cards",
  "Ultimate Collector duelists",
  "Device statistics",
];

const list = (cls, icon, title, items) =>
  `<section class="link-list ${cls}"><h3>${SETTINGS_ICONS[icon]}<span>${title}</span></h3><ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul></section>`;

// The first tab: makes a code, or shows the one just made, one character to a box.
const makeCodeBox = (code, linked, open, btn, esc) =>
  `<section class="link-box" data-link-pane="make"${open ? "" : " hidden"}><h3>${linked ? "Add another device" : "This is my first device"}</h3>${
    code
      ? `<p>Enter this code on your other device:</p><p class="device-link-code" data-no-i18n aria-label="${esc(code)}">${[...code].map((letter) => `<span>${esc(letter)}</span>`).join("")}</p><div class="link-code-foot"><small>Expires in 24 hours. Each code can be used once.</small><button type="button" data-copy-link="${esc(code)}">${SETTINGS_ICONS.copy}<span>Copy</span></button></div>`
      : `<p>Make a code here and type it on the other one.</p>${btn("Generate code", "device-sync-create", "", linked ? "" : "main-action")}`
  }</section>`;
// The second tab: takes the code of the other device.
const typeCodeBox = (linked, open, btn) =>
  `<section class="link-box" data-link-pane="type"${open ? "" : " hidden"}><h3>I have a code</h3>${linked ? "<p>Or join another device's link with its code</p>" : ""}<label for="device-link-code">Code from your other device</label><input id="device-link-code" maxlength="12" autocapitalize="characters" autocomplete="off" spellcheck="false" enterkeyhint="go">${btn("Link Devices", "device-sync-join", "", "main-action")}</section>`;
// A linked device: its link, the last sync and the two buttons for it.
const linkedBox = ({ id, when, error }, btn, esc) =>
  `<section class="link-box link-state"><p>This device is linked. Unlocks sync automatically while online in menus.</p><p class="muted" data-no-i18n>${translateWith("Link ID {0} · Last sync {1}", esc(id), esc(when))}${error ? `<br>${translateWith("Last error: {0}", esc(error))}` : ""}</p><div class="link-actions">${btn("Sync now", "device-sync-now", "", "main-action")}${btn("Disconnect this device", "device-sync-unlink")}</div></section>`;

// link: null, or {id, when, error} of the link this device is on. code: a code made just now. message: how the last button
// went. betting: Shadow Betting is unlocked, so its save is shared too. The tab stays open while the window is drawn again.
let openPane = "make";
export function linkDevicesMarkup(
  { link, code = "", message = "", betting = false },
  btn,
  esc,
) {
  if (code) openPane = "make";
  return `<div class="window-body link-devices">${message ? `<p class="link-message" role="status">${esc(message)}</p>` : ""}${link ? linkedBox(link, btn, esc) : ""}${tabsMarkup(
    [
      ["make", "Generate code"],
      ["type", "I have a code"],
    ],
    "data-link-tab",
    openPane,
    "Link devices",
  )}${makeCodeBox(code, !!link, openPane === "make", btn, esc)}${typeCodeBox(!!link, openPane === "type", btn)}<div class="link-lists">${list("link-shared", "shared", "Shared", betting ? [...SHARED, SHARED_BETTING] : SHARED)}${list("link-own", "display", "Stays on this device", OWN)}</div></div>`;
}

globalThis.document?.addEventListener?.("click", async (event) => {
  const tab = event.target.closest?.("[data-link-tab]");
  if (tab) {
    openPane = tab.dataset.linkTab;
    openTab(tab);
    for (const pane of tab
      .closest(".link-devices")
      .querySelectorAll("[data-link-pane]"))
      pane.hidden = pane.dataset.linkPane !== openPane;
    return;
  }
  const copy = event.target.closest?.("[data-copy-link]");
  if (copy && (await copyText(copy.dataset.copyLink)))
    copy.querySelector("span").textContent = "Copied";
});
