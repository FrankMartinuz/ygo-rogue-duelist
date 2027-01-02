// The Options window of a duel (gear button) and the Surrender window it opens.
// Music and Sound Effects sit on top (user, 2026-12-25, UI idea 40.3), so nobody has to open Settings to turn the music
// down: they are the sliders of Settings › Sound, with the same ids, so mobile.js's slider handler plays them live.
// mobile.js chooses the rows, since each kind of duel (solo, Tag, rooms, Free Duel, tutorial) offers its own.

// Lucide glyphs (assets/CREDITS.md).
const glyph = (paths) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
const FLAG = glyph(
  '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
);
const SLIDERS = glyph(
    '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>',
  ),
  LIST = glyph('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  GEM = glyph(
    '<path d="M6 3h12l4 6-10 13L2 9ZM11 3 8 9l4 13 4-13-3-6M2 9h20"/>',
  ),
  COINS = glyph(
    '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4M16.71 13.88l.7.71-2.82 2.82"/>',
  ),
  REPORT = glyph(
    '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2ZM12 7v2M12 13h.01"/>',
  ),
  LEAVE = glyph(
    '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  ),
  AGAIN = glyph(
    '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5"/>',
  );
// Each row's icon by its data-do.
const ICONS = {
  "duel-settings": SLIDERS,
  log: LIST,
  "relic-ledger": GEM,
  "active-curses": GEM,
  "coin-bonuses": COINS,
  "flag-behaviour": REPORT,
  surrender: FLAG,
  "draft-surrender": FLAG,
  pause: LEAVE,
  "lesson-leave": LEAVE,
  "sandbox-leave": LEAVE,
  "sandbox-bracket": LEAVE,
  "sandbox-rematch": AGAIN,
  "sandbox-setup": SLIDERS,
};
const DANGER = new Set(["surrender", "draft-surrender"]);

/** One row of the window: icon, name, what it is for, arrow. */
export const optionRow = (label, action, note = "") =>
  `<button type="button" class="option-row${DANGER.has(action) ? " option-danger" : ""}" data-do="${action}"><i class="option-icon">${ICONS[action] || LIST}</i><span><b>${label}</b>${note ? `<small>${note}</small>` : ""}</span></button>`;

/**
 * sound: the slider rows; buttons: the rows (optionRow), already joined; toggles: a few switches of Settings;
 * leave: [label, action] of the button beside Resume, or null.
 */
export const duelOptionsMarkup = (
  sound,
  buttons,
  { toggles = "", leave = null, resume = "close" } = {},
) =>
  `<div class="window-body duel-options"><div class="settings-v2 duel-options-sound">${sound}</div><div class="duel-options-grid">${buttons}</div>${toggles ? `<div class="settings-v2 duel-options-toggles">${toggles}</div>` : ""}</div><div class="window-actions">${leave ? `<button data-do="${leave[1]}">${leave[0]}</button>` : ""}<button class="primary" data-do="${resume}">Resume</button></div>`;

// ask: the question; explain: what surrendering ends; back: the data-do of "Keep dueling" (it differs, since a solo duel also wakes the CPU).
// A normal tap surrenders (user, 2026-12-30): this window already asks first.
export const surrenderMarkup = (ask, explain, back) =>
  `<div class="window-body window-ask"><i class="ask-icon">${FLAG}</i><h3>${ask}</h3><p>${explain}</p></div><div class="window-actions surrender-actions"><button class="danger" data-do="confirm-surrender">Surrender</button><button class="primary" data-do="${back}">Keep dueling</button></div>`;
