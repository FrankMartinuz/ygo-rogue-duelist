// The Options window of a duel (gear button) and the Surrender window it opens.
// Music and Sound Effects sit on top (user, 2026-12-25, UI idea 40.3), so nobody has to open Settings to turn the music
// down: they are the sliders of Settings › Sound, with the same ids, so mobile.js's slider handler plays them live.
// mobile.js makes the buttons, since each kind of duel (solo, Tag, rooms, Free Duel, tutorial) offers its own.

// sound: the slider rows; buttons: the markup of the window's buttons, already joined.
export const duelOptionsMarkup = (sound, buttons) =>
  `<div class="settings-v2 duel-options-sound">${sound}</div><div class="duel-options-grid">${buttons}</div>`;

const FLAG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/></svg>';
// ask: the question; explain: what surrendering ends; back: the data-do of "Keep dueling" (it differs, since a solo duel also wakes the CPU).
// A normal tap surrenders (user, 2026-12-30): this window already asks first.
export const surrenderMarkup = (ask, explain, back) =>
  `<div class="window-body window-ask"><i class="ask-icon">${FLAG}</i><h3>${ask}</h3><p>${explain}</p></div><div class="window-actions surrender-actions"><button class="danger" data-do="confirm-surrender">Surrender</button><button class="primary" data-do="${back}">Keep dueling</button></div>`;
