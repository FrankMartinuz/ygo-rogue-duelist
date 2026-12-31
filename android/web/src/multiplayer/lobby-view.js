// The parts Tag Duels, Draft Duels and Ultimate Collector share before a match (approved mockups 56-59, user, 2026-12-31):
// the buttons that find a room, the Join screen and the room itself. Markup only, each mode passes its own data attribute;
// looks in styles/mobile/_70-online.scss.
const line = (path) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
// Glyphs from Lucide (ISC, assets/CREDITS.md).
const ICONS = {
  quick: line("M13 2L4 14h7l-1 8 9-12h-7z"),
  host: line("M3 11l9-8 9 8M5 9.500V21h7M9 21v-7h4M19 14v6M16 17h6"),
  join: line("M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"),
  refresh: line(
    "M3 12a9 9 0 0 1 15-6.700L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.700L3 16M3 21v-5h5",
  ),
  win: line(
    "M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4M12 15v4M8 21h8",
  ),
  lose: line(
    "M12 2a9 9 0 0 0-6 15.700V21h12v-3.300A9 9 0 0 0 12 2M9 12h.010M15 12h.010M10 21v-3M14 21v-3",
  ),
  duel: line(
    "M14.500 17.500L3 6V3h3l11.500 11.500M13 19l6-6M16 16l4 4M14.500 6.500L18 3h3v3l-3.500 3.500M5 14l4 4M7 17l-3 3",
  ),
  watch: line(
    "M2 12c2.500-4.700 5.800-7 10-7s7.500 2.300 10 7c-2.500 4.700-5.800 7-10 7s-7.500-2.300-10-7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  ),
};
export const lobbyIcon = (name) => ICONS[name] || "";

/** Quick Match over Host and Join. actions: {quick, host, join}; off disables all three. */
export const connectButtons = (attr, actions, { off = false, host } = {}) => {
  const button = (key, text) =>
    `<button class="start-run connect-${key}${key === "quick" ? " quick-match-button" : ""}" ${attr}="${actions[key]}" ${off ? "disabled" : ""}>${ICONS[key]}<span>${text}</span></button>`;
  return `${button("quick", "Quick Match")}${button("host", host || "Host")}${button("join", "Join")}`;
};

/** Who plays, with the button back to the choice. name and note are already escaped. */
export const lobbyDuelist = ({ sprite, name, note = "", back }) =>
  `<div class="lobby-duelist"><img src="assets/${sprite}" alt=""><span><b>${name}</b>${note ? `<small>${note}</small>` : ""}</span>${back}</div>`;

/** What a match of Ultimate Collector is worth, each with its icon (approved mockup 62). */
export const collectorStakes = () =>
  `<ul class="collector-stakes">${[
    ["gold", "win", "Win and take 5 cards from your opponent."],
    ["red", "lose", "Lose and this duelist is gone forever."],
    ["blue", "duel", "Best of three Duels."],
  ]
    .map(
      ([tone, icon, text]) =>
        `<li><i class="desk-tile ${tone}">${ICONS[icon]}</i><span>${text}</span></li>`,
    )
    .join("")}</ul>`;

/** The Join screen: who plays, the code with its buttons, the open rooms. */
export const joinScreen = ({ duelist, code, buttons, rooms, cls = "" }) =>
  `<section class="tag-join-screen lobby-join ${cls}"><h2>Join a room</h2>${duelist}<div class="lobby-code">${code}<div class="lobby-code-actions">${buttons}</div></div>${rooms}</section>`;

/** Rows of a room's settings, each [label, value]. */
export const roomFacts = (rows) =>
  rows.length
    ? `<dl class="room-facts">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`
    : "";

/**
 * A room before the match: code and player count, the players, what the room plays with, and the buttons at the foot.
 * `count` is [players, seats]; `top` stands over the players (the score of a match under way).
 */
export const roomScreen = ({
  code,
  count,
  players,
  top = "",
  side = "",
  status = "",
  buttons = "",
  cls = "",
}) =>
  `<section class="tag-room lobby-room ${cls}"><div class="lobby-stage">${top}${players}</div><div class="lobby-side"><div class="tag-room-heading"><div><small>ROOM CODE</small>${code}</div><h2>${count[0]} / ${count[1]} players</h2></div>${side}</div><div class="lobby-foot">${status ? `<p role="status">${status}</p>` : ""}${buttons ? `<div class="draft-room-actions">${buttons}</div>` : ""}</div></section>`;

// Won duels as filled marks, up to the wins the match needs.
const MAX_MARKS = 9;
const winMarks = (won, target) =>
  target > MAX_MARKS
    ? ""
    : `<span class="match-marks" aria-hidden="true">${Array.from({ length: target }, (_, i) => `<i class="${i < won ? "on" : ""}"></i>`).join("")}</span>`;

/** The duels a match has played. */
export const gamesList = (games) =>
  `<ol class="match-games">${games.map((one) => `<li><b>Duel ${one.game}</b><span>${one.turns ? `${one.turns} turns` : ""}</span><em class="${one.result.toLowerCase()}">${one.result}</em></li>`).join("")}</ol>`;

/**
 * The score of a match between or after its duels (approved mockup 61). sides: yours, then the other one, each
 * {members: [{sprite, name, relics}], won, note}. games: [{game, turns, result: "Won" | "Lost" | "Tied", note}].
 */
export const matchScreen = ({
  title,
  sides,
  target,
  games = [],
  text = "",
  status = "",
  buttons,
  cls = "",
}) =>
  `<section class="match-screen ${cls}"><div class="match-body"><h2>${title}</h2><p class="match-score" data-no-i18n><b>${sides[0].won}</b><span>–</span><b>${sides[1].won}</b></p><div class="match-sides">${sides
    .map(
      (side) =>
        `<div class="match-side"><div class="match-portraits">${side.members.map((one) => (one.sprite ? `<img src="assets/${one.sprite}" alt="" draggable="false">` : "")).join("")}</div><strong data-no-i18n>${side.members.map((one) => one.name).join(" · ")}</strong>${winMarks(side.won, target)}${side.note || ""}${side.members.some((one) => one.relics) ? `<span class="draft-relic-set">${side.members.map((one) => one.relics || "").join("")}</span>` : ""}</div>`,
    )
    .join(
      "",
    )}</div>${games.length ? gamesList(games) : ""}${text}</div><div class="lobby-foot">${status ? `<p role="status">${status}</p>` : ""}<div class="draft-room-actions">${buttons}</div></div></section>`;
