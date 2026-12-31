// Pieces of the Settings screen's tabs that need no game state: the head of a tab with its reset icon and the box that leads
// to the saved replays (user, 2026-12-25, UI ideas 79.3 and 84.1).
// Imported by mobile.js.
import { deskRow } from "./settings-desk.js";
import { RESET_ICON } from "./settings-reset.js";

// A tab's title with "Reset to default" at the top right; setting-defaults.js switches the icon on once something on the
// tab differs from its default.
export const settingsPaneHead = (title, tab) =>
  `<div class="settings-pane-head"><h2>${title}</h2><button type="button" class="settings-reset-icon" data-do="settings-reset" data-tab="${tab}" aria-label="Reset to default" title="Reset to default" disabled>${RESET_ICON}</button></div>`;

// The saved replays of Replays & Stats, how many of those kept at most, and the way to them. kept: replays.js
// replayCount(), or null while it is read; date: when the oldest one was played.
export function replayBox(kept, most, date) {
  const text = !kept
    ? ""
    : kept.count
      ? `The oldest one is from ${date}`
      : "Your next duels are saved here.";
  return `<div class="replay-box" data-replay-box><div class="replay-count"><b>Saved replays</b><strong data-no-i18n>${kept ? kept.count : "–"} / ${most}</strong><progress max="${most}" value="${kept?.count || 0}"></progress></div>${deskRow({ icon: "replays", title: "Watch replays", text, action: "replays-open" })}</div>`;
}
