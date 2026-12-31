// Parts of the duel setup screen of Watch CPU duel and Free Duels (cpu-viewer.js, sandbox-setup.js): the search field
// above the duelists and Watch CPU duel's match-up poster (user, 2026-12-25, UI ideas 61.1 and 62.1).
import { foldSearch, t } from "../core/i18n.js";
// Escapes text for HTML.
const esc = (text) =>
  String(text ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
// Whether every word of the query is in the name, in English or as the screen shows it (translated names and the
// original Japanese ones). Case and accents are ignored.
export function nameMatches(name, query) {
  const shown = foldSearch(`${name} ${t(name)}`);
  return foldSearch(query)
    .split(/\s+/)
    .every((word) => shown.includes(word));
}
export const rosterSearchField = (query, label) =>
  `<input type="search" class="roster-search" data-roster-search placeholder="${label}" aria-label="${label}" value="${esc(query)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">`;
// Name of a CPU deck's tab, for decks without a label of their own.
const TIER_NAMES = ["Tier 1", "Tier 2", "Tier 3", "Endless"];
// "50 main deck cards · 3 Extra Deck".
export const deckSize = (deck) =>
  `${deck.main.length} main deck cards${deck.extra.length ? " · " + deck.extra.length + " Extra Deck" : ""}`;
// What a tier's button reads when its deck is one of the campaign's: 1, 2, 3 and the endless sign.
const TIER_SIGNS = {
  "Tier 1": "1",
  "Tier 2": "2",
  "Tier 3": "3",
  Endless: "∞",
};
// The tier buttons of a duelist's campaign decks.
export const tierTabs = (records, chosen, side) =>
  `<div class="cpu-tier-tabs">${records
    .map((record, tier) => {
      const label = record.label || TIER_NAMES[tier] || "Deck";
      return `<button data-cpu="tier" data-side="${side}" data-tier="${tier}" class="${chosen === tier ? "active" : ""}" aria-pressed="${chosen === tier}" aria-label="${esc(label)}" title="${esc(label)}">${esc(TIER_SIGNS[label] || label)}</button>`;
    })
    .join("")}</div>`;
const line = (path) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
// Glyphs from Lucide (ISC, assets/CREDITS.md).
const ICONS = {
  editor: line("M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z"),
  tournament: line("M4 4h5v6H4M4 14h5v6H4M9 7h4v10H9M13 12h7"),
  random: line(
    "M4 4h16v16H4zM8.500 8.500h.010M15.500 15.500h.010M15.500 8.500h.010M8.500 15.500h.010",
  ),
  exit: line("M18 6L6 18M6 6l12 12"),
  flag: line("M5 21V4h12l-2 4 2 4H5"),
  back: line("M15 18l-6-6 6-6"),
  deck: line(
    "M2 12c2.500-4.700 5.800-7 10-7s7.500 2.300 10 7c-2.500 4.700-5.800 7-10 7s-7.500-2.300-10-7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  ),
  duel: line(
    "M14.500 17.500L3 6V3h3l11.500 11.500M13 19l6-6M16 16l4 4M14.500 6.500L18 3h3v3l-3.500 3.500M5 14l4 4M7 17l-3 3",
  ),
  plus: line("M12 5v14M5 12h14"),
  skip: line("M5 5l7 7-7 7zM13 5l7 7-7 7z"),
};
export const setupIcon = (name) => ICONS[name] || "";
/** A button of the header: icon and text on wide screens, the icon alone on phones. */
export const setupTool = (action, icon, text, cls = "") =>
  `<button class="${cls}" data-cpu="${action}" aria-label="${text}" title="${text}">${ICONS[icon]}<span>${text}</span></button>`;
// The seats of the duel (approved mockups 64 and 67, user, 2026-12-31): each duelist on their team's ground, with their
// deck below. Tapping a duelist makes the roster choose for that seat. seats: [{side, label, active, character, own,
// records, tier, deck}]. change adds the button that opens the roster on a phone (Free Duels).
export function matchPoster(seats, { change = false } = {}) {
  const seat = ({ side, label, active, character, own, records, tier, deck }) =>
    `<section class="cpu-poster-deck ${side & 1 ? "red" : "blue"} ${active ? "active" : ""}"><button class="cpu-poster-side ${active ? "active" : ""}" data-cpu="side" data-side="${side}" aria-pressed="${active}" aria-label="${label} · ${esc(own?.title || character.name)}"><img src="assets/${esc(character.sprite)}" alt=""><b class="cpu-seat">${label}</b></button><h3>${esc(own?.title || character.name)}</h3><p>${own ? `<small>Played by</small> ${esc(character.name)}` : deckSize(deck)}</p>${own ? `<button class="cpu-clear-own" data-cpu="clear-own" data-side="${side}">Use campaign deck</button>` : tierTabs(records, tier, side)}<div class="cpu-seat-buttons">${change ? `<button class="cpu-change" data-cpu="side" data-side="${side}">Change</button>` : ""}<button class="cpu-inspect-deck" data-cpu="deck" data-side="${side}" aria-label="Inspect deck">${ICONS.deck}<span>Inspect deck</span></button></div></section>`;
  return `<div class="cpu-match${seats.length > 2 ? " four" : ""}">${seats.map(seat).join("")}</div>`;
}
