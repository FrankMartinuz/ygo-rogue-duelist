// Collection > Replays (user, 2026-12-28): every duel kept on this device as a row with both duelists, the date and time,
// a share and a play button (mockup 36, 2026-12-31). Drawn by mobile.js (renderReplays).
import { t } from "../core/i18n.js";
import { replayTeams } from "../replays/replay-files.js";
const UNKNOWN_SPRITE = "time-wizard.png";
const shareIcon =
  '<svg class="navigation-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="2.8"/><circle cx="6" cy="12" r="2.8"/><circle cx="18" cy="19" r="2.8"/><path d="m8.5 10.6 7-4.1M8.5 13.4l7 4.1"/></svg>';
const playIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 4l12 8-12 8z"/></svg>';
// One side of the picture: its duelist, or both partners of a Tag Duel.
const sideMarkup = (ids, characters, esc) =>
  `<span class="replay-side">${ids
    .map(
      (id) =>
        `<img loading="lazy" src="assets/${esc(characters[id]?.sprite || UNKNOWN_SPRITE)}" alt="">`,
    )
    .join("")}</span>`;
// rows: replays.js replayRows(). characters: id -> duelist. language: for the date.
export function replayTiles(rows, { characters, esc, language }) {
  const when = new Intl.DateTimeFormat(language || undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return rows
    .map((row) => {
      const teams = replayTeams(row.meta) || [[null], [null]],
        names = teams.map((side) =>
          side
            .map((id) => t(characters[id]?.name || "Unknown duelist"))
            .join(", "),
        ),
        date = when.format(new Date(row.at)),
        label = esc(`${names.join(" vs. ")}, ${date}`),
        id = `data-replay="${esc(row.id)}"`;
      return `<article class="replay-tile"><span class="replay-poster">${teams.map((side) => sideMarkup(side, characters, esc)).join("")}</span><div class="replay-names"><b data-no-i18n>${esc(names.join(" vs. "))}</b><time data-no-i18n datetime="${new Date(row.at).toISOString()}">${esc(date)}</time></div><button class="replay-share" data-do="share-replay" ${id} aria-label="Share replay" title="Share replay">${shareIcon}</button><button class="replay-watch" data-do="watch-replay" ${id} aria-label="${label}" title="${esc(names.join(" vs. "))}">${playIcon}</button></article>`;
    })
    .join("");
}
