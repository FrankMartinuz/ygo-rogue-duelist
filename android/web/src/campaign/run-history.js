// Collection > Run History: one row per finished run (user, 2026-12-25, UI ideas 70.1 and 70.2). The duelist (opens the run card),
// mode, level, date and Won or Lost (mockup 35, 2026-12-31). The rest of the row opens victories, LP, coins, the run's
// relics, the replays and the timeline inside it; mobile.js builds the last two only then.
import { currentLocale } from "../core/i18n.js";
import { relicImage } from "../cosmetics/ui-art.js";
import { lpText } from "../engine/lp-cap.js";
import { coinLabel } from "../shop/coin-label.js";
import { runLength } from "./run-shape.js";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const OPEN_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 6l6 6-6 6"/></svg>';

// "Dec 24, 11:30"; the year only for older years.
function runDate(row, now = new Date()) {
  const seconds = row.finished_at || row.started_at;
  if (!seconds) return "Date not recorded";
  const date = new Date(seconds * 1000);
  return date.toLocaleString(currentLocale(), {
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
// Mode, level and loop, each in its own element so every one is translated by itself.
function runMode(row, content) {
  const partner = content.characters[row.partner]?.name || "teammate",
    parts = [
      row.mode === "tag" ? `Tag with ${partner}` : "Solo",
      row.easy
        ? "Easy"
        : row.raid
          ? "Raider"
          : `Level ${row.challenge_level || 0}`,
    ];
  if (row.loop) parts.push(`Loop ${row.loop + 1}`);
  return parts.map((part) => `<span>${esc(part)}</span>`).join(" · ");
}
// The run's relics in the order it got them, each once (×2 for copies); a tap shows the effect (mobile.js 'route-relic').
// Relics of a mod that is not installed any more are left out.
function runRelics(row, content) {
  const owned = row.artifacts || [],
    known = [...new Set(owned)].filter(
      (id) => content.artifacts[id] && content.artifactInfo[id],
    );
  if (!known.length) return "";
  return `<div class="run-relics">${known
    .map((id) => {
      const copies = owned.filter((other) => other === id).length;
      return `<button type="button" class="run-relic" data-do="route-relic" data-relic="${esc(id)}" aria-label="${esc(content.artifacts[id][0])}"><img loading="lazy" decoding="async" src="${relicImage(content.artifactInfo[id].art)}" alt="">${copies > 1 ? `<span>×${copies}</span>` : ""}</button>`;
    })
    .join("")}</div>`;
}
const runNumber = (label, value) =>
  `<span><small>${label}</small><b>${value}</b></span>`;

// index: the row's place in the history, which the run card and Details buttons send back.
export function runRowMarkup(row, index, content) {
  const duelist = content.characters[row.character],
    won = row.result === "complete";
  return `<article class="panel run-history-row ${won ? "run-won" : "run-lost"}"><button class="run-history-card" data-do="run-card-view" data-index="${index}" aria-label="View run card"><img loading="lazy" src="assets/${duelist?.sprite}" alt=""></button><div class="run-name"><h2>${esc(duelist?.name || "Unknown character")}</h2><p>${runMode(row, content)}</p><p><time>${runDate(row)}</time></p></div><b class="run-result">${won ? "Won" : "Lost"}</b><button type="button" class="run-details-button" data-do="run-details" data-index="${index}" aria-expanded="false" aria-label="Details">${OPEN_ICON}</button><div class="run-numbers">${runNumber("Victories", `${row.round || 0} / ${runLength(row)}`)}${runNumber("LP", lpText(row.lp || 0))}${runNumber("Coins", coinLabel(row.gold))}</div>${row.loss?.text ? `<p class="run-loss">${esc(row.loss.text)}</p>` : ""}${runRelics(row, content)}<div class="run-details" hidden></div></article>`;
}
// Opens or closes the details of the row `button` belongs to; markup() builds them the first time.
export function toggleRunDetails(button, markup) {
  const box = button.closest(".run-history-row").querySelector(".run-details");
  if (!box.innerHTML) box.innerHTML = markup();
  box.hidden = !box.hidden;
  button.setAttribute("aria-expanded", String(!box.hidden));
}
