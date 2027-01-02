// The duel screen's fixed places for its controls: the card panel with the chosen card's actions, the counts of the two
// hands and the Battle / End turn buttons. Looks: styles/mobile/_56-duel-board.scss. Imported by mobile.js.
import { pageRect } from "../ui/ui-zoom.js";

// Lucide glyphs (assets/CREDITS.md).
const glyph = (paths, name) =>
  `<svg class="duel-glyph ${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
const GLYPHS = {
  extra:
    '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/>',
  grave:
    '<path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"/>',
  banished: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  field:
    '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
  hand: '<rect width="12" height="16" x="3" y="5" rx="2"/><path d="M8 5V4a2 2 0 0 1 2.4-1.96l8.8 1.8a2 2 0 0 1 1.56 2.36l-2.4 11.7a2 2 0 0 1-2.4 1.56L15 19.3"/>',
  attack:
    '<path d="m14.5 17.5-11-11V3h3.5l11 11"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
  defense:
    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  read: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
};
/** An icon of the duel screen by name (a pile's kind, "field", "hand" ...); empty for a name without one. */
export const duelGlyph = (name) =>
  GLYPHS[name] ? glyph(GLYPHS[name], `glyph-${name}`) : "";

/** How many cards a player holds, for their Life Points bar. */
export const handCountMarkup = (count) =>
  `<em class="hand-count" title="Hand">${duelGlyph("hand")}<b>${count}</b></em>`;

/** Keeps the two counts in step with the hand rows while the draws of an update play. */
export function syncHandCounts(root) {
  for (const [bar, row] of [
    [".life:not(.enemy)", ".hand"],
    [".life.enemy", ".enemy-hand"],
  ]) {
    const count = root.querySelector(`.lpbar ${bar} .hand-count b`),
      hand = root.querySelector(`.duel ${row}`);
    if (count && hand) count.textContent = String(hand.children.length);
  }
}

/** The panel's short ATK / DEF line and the button that opens the whole card (phones hide the long version). */
export const panelExtras = (id, atk, defense) =>
  `${atk === null ? "" : `<div class="panel-stats"><span>${duelGlyph("attack")}${atk}</span><span>${duelGlyph("defense")}${defense}</span></div>`}<button type="button" class="panel-read" data-inspect="${id}" aria-label="Details" title="Details">${duelGlyph("read")}</button>`;

/**
 * Battle and End turn, always in the same place. In the Battle Phase the first one leads to Main Phase 2.
 * `open` tells whether a phase (8, 256, 512) can be entered now.
 */
export function turnButtonsMarkup(open) {
  const second = !open(8) && open(256),
    button = (phase, label, name) =>
      `<button type="button" class="${name}" data-phase="${phase}" ${open(phase) ? "" : "disabled"}>${label}</button>`;
  return `<div class="duel-turn-buttons">${second ? button(256, "Main Phase 2", "duel-battle") : button(8, "Battle", "duel-battle")}${button(512, "End turn", "duel-end")}</div>`;
}

// Where a wide screen shows the phases (Settings > Display): the column on the right, between the two fields, or both.
export const PHASE_PLACES = [
  ["side", "On the right"],
  ["center", "In the center"],
  ["both", "Both"],
];
export const phasePlace = (settings) =>
  PHASE_PLACES.some(([place]) => place === settings?.phasePlace)
    ? settings.phasePlace
    : "side";

/**
 * The phase strip, once for each place it is shown in. `phases` lists [phase, short name, full name]; `lit` tells which
 * one the duel is in. The strip between the fields ends with Battle and, apart from it, End turn. Upright screens always
 * show the first strip alone, without those buttons (_56-duel-board.scss).
 */
export function phaseStripsMarkup(phases, lit, open, place, spent = false) {
  const strip = phases
      .map(
        ([phase, label, name]) =>
          `<button data-phase="${phase}" class="${lit(phase) ? "active" : ""}" ${open(phase) ? "" : "disabled"}><span class="phase-short">${label}</span><span class="phase-full">${name}</span></button>`,
      )
      .join(""),
    hint = spent ? " attacks-spent" : "",
    center = `<div class="phases center-phases${hint}">${strip}${turnButtonsMarkup(open)}</div>`;
  return (
    (place === "center" ? "" : `<div class="phases${hint}">${strip}</div>`) +
    (place === "side" ? "" : center)
  );
}

/** Puts a board card's action buttons in the card panel. False when the panel is not on screen. */
export function dockActions(pop, source) {
  const panel = source.closest(".duel:not(.cpu-watch)")
    ? document.querySelector(".duel > .inspection")
    : null;
  if (!panel?.offsetParent) return false;
  const box = pageRect(panel),
    read = panel.querySelector(".panel-read"),
    pad = parseFloat(getComputedStyle(panel).paddingLeft) || 0,
    right = read?.offsetParent ? pageRect(read).left - 8 : box.right - pad;
  pop.classList.add("docked");
  pop.style.left = `${box.left + pad}px`;
  pop.style.width = `${right - box.left - pad}px`;
  // Wide screens keep the foot of the column free for them, below the text.
  const bottom = matchMedia("(orientation: portrait)").matches
    ? box.bottom
    : pageRect(panel.parentElement).bottom;
  pop.style.top = `${bottom - pad - pop.offsetHeight}px`;
  return true;
}
