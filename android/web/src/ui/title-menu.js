// The main menu (mockup approved 2026-12-31): the duelist on the night road, Continue and New Run as large buttons, every
// other choice as a tile with an icon. mobile.js draws it (renderTitle) and answers the taps through data-menu; looks in
// styles/mobile/_57-title-menu.scss.
import { CITY } from "../campaign/route-lanes.js";
import { EDITION } from "../core/edition.js";

// Lucide glyphs (assets/CREDITS.md), one per menu entry, with the tile's colour from the palette.
const ICONS = {
  continue: [
    "action",
    '<path d="M5 5a2 2 0 0 1 3-1.7l12 7a2 2 0 0 1 0 3.4l-12 7A2 2 0 0 1 5 19z"/>',
  ],
  characters: ["blue", '<path d="M5 12h14"/><path d="M12 5v14"/>'],
  sandbox: [
    "blue",
    '<path d="m14.5 17.5-11-11V3h3.5l11 11"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/><path d="m14.5 6.5 3.5-3.5h3v3l-3.5 3.5"/><path d="m5 14 4 4"/><path d="m7 17-3 3"/><path d="m3 19 2 2"/>',
  ],
  "cpu-draft": [
    "gold",
    '<rect width="8" height="12" x="2" y="6" rx="1"/><rect width="8" height="12" x="14" y="6" rx="1"/><path d="M4.5 10h3"/><path d="M16.5 10h3"/>',
  ],
  online: [
    "green",
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  ],
  collection: [
    "purple",
    '<rect width="12" height="16" x="3" y="5" rx="2"/><path d="M8 5V4a2 2 0 0 1 2.4-1.96l8.8 1.8a2 2 0 0 1 1.56 2.36l-2.4 11.7a2 2 0 0 1-2.4 1.56L15 19.3"/>',
  ],
  cosmetics: [
    "red",
    '<path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
  ],
  stats: [
    "gold",
    '<path d="M3 3v18h18"/><path d="M8 17v-4"/><path d="M13 17V8"/><path d="M18 17V5"/>',
  ],
  tutorial: [
    "muted",
    '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  ],
  cpu: [
    "muted",
    '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  ],
  "duel-bets": [
    "purple",
    '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/>',
  ],
  gallery: [
    "green",
    '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  ],
  "draft-pvp": [
    "gold",
    '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/>',
  ],
  tag: [
    "blue",
    '<path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/>',
  ],
  "main-menu": ["blue", '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>'],
  collector: [
    "red",
    '<path d="M11.56 3.27a.5.5 0 0 1 .88 0l2.95 5.6a1 1 0 0 0 1.52.3l4.28-3.67a.5.5 0 0 1 .8.52l-2.84 10.25a1 1 0 0 1-.95.73H5.81a1 1 0 0 1-.96-.73L2.02 6.02a.5.5 0 0 1 .8-.52l4.27 3.67a1 1 0 0 0 1.52-.3z"/><path d="M5 21h14"/>',
  ],
  settings: [
    "muted",
    '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  ],
};
// An entry without an icon of its own (a new mode) gets a star.
const OTHER = [
  "red",
  '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1Z"/>',
];
const iconOf = (action) => ICONS[action] || OTHER;
const glyph = (action) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${iconOf(action)[1]}</svg>`;

// The night road behind the duelist, drawn around the point where the road ends.
const SCENE = `<svg class="title-scene" viewBox="-430 -560 860 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><path class="far" d="M0 0-774-560H-731ZM0 0-533-560H-490ZM0 0-310-560H-267ZM0 0-103-560H-60ZM0 0 69-560H112ZM0 0 275-560H318ZM0 0 490-560H533ZM0 0 722-560H765Z"/><g transform="scale(1.39)">${CITY}</g><path class="ground" d="M-1400 0H1400V340H-1400Z"/><path class="road" d="M-130 0H130L560 340H-560Z"/><path class="lane" d="M-43 0H43L187 340H-187Z"/><path class="edge" d="M-131.6 0H-128.4L-553.3 340H-566.7ZM128.4 0H131.6L566.7 340H553.3Z"/><path class="lane-edge" d="M-44.9 0H-41.7L-180 340H-193.4ZM41.7 0H44.9L193.4 340H180Z"/></svg>`;

/** The picture side of the menu: scene, duelist (an image address) and the game's logo. */
export const titleStageMarkup = (duelist) =>
  `<div class="title-stage">${SCENE}<img class="title-duelist" src="${duelist}" alt="" draggable="false"><img class="game-logo" src="assets/rogue-duelist-logo.png" alt="${EDITION.name}"></div>`;

const LARGE = ["continue", "characters"];
/** Entries that are not tiles: settings is an icon at the top. */
const TOP = ["settings"];

/** The settings icon, for the row at the top; "" where the menu has no such entry. */
export function titleSettingsMarkup(menu) {
  const index = menu.findIndex((item) => item[4] === "settings");
  return index < 0
    ? ""
    : `<button class="title-settings" data-menu="${index}" aria-label="Settings" title="Settings">${glyph("settings")}</button>`;
}

/**
 * The menu's buttons. `menu` holds [label, card id, frame, note, action] rows; `text` escapes and translates a label;
 * `progress` is the line under Continue.
 */
export function titleButtonsMarkup(menu, { text, progress = "" }) {
  const rows = menu.map((item, index) => ({
      index,
      label: text(item[0]),
      action: item[4],
    })),
    large = LARGE.flatMap((action) => rows.filter((x) => x.action === action)),
    tiles = rows.filter((x) => !LARGE.concat(TOP).includes(x.action)),
    odd = tiles.length % 3;
  return `<nav class="title-menu">${large
    .map(
      (x) =>
        `<button class="title-large title-${x.action}" data-menu="${x.index}">${glyph(x.action)}<span><b>${x.label}</b>${x.action === "continue" && progress ? `<small>${progress}</small>` : ""}</span></button>`,
    )
    .join(
      "",
    )}<div class="title-tiles" data-left="${odd}">${tiles.map((x) => `<button class="title-tile" data-menu="${x.index}"><i class="tone-${iconOf(x.action)[0]}">${glyph(x.action)}</i><b>${x.label}</b></button>`).join("")}</div></nav>`;
}

// The Online page: what each mode is, who stands on its card, and the card's colour (approved mockup 55).
const MODES = {
  tag: {
    text: "A run with a friend, against the CPU",
    foot: "2 players, same team",
    duelists: ["Yami Yugi", "Joey Wheeler"],
    tone: "blue",
  },
  "draft-pvp": {
    text: "Open packs, build a deck and challenge others",
    foot: "1v1 or 2v2",
    duelists: ["Seto Kaiba", "Mako Tsunami"],
    tone: "gold",
  },
  collector: {
    text: "Put one of your saves at stake against others",
    foot: "Defeat is permanent",
    duelists: ["Yami Marik"],
    tone: "red",
  },
};
const COVER = ["Yami Yugi", "Seto Kaiba"];

/**
 * The Online page. `menu` as in titleButtonsMarkup, with a row whose action is "main-menu" for the way back;
 * `characters` gives the portraits, and a name it does not know is left out.
 */
export function onlinePageMarkup(menu, { text, characters }) {
  const art = (names) =>
    names
      .map((name) => characters.find((one) => one.name === name && one.sprite))
      .filter(Boolean)
      .map((one) => `<img src="assets/${one.sprite}" alt="" draggable="false">`)
      .join("");
  const back = menu.findIndex((item) => item[4] === "main-menu"),
    card = (item, index) => {
      const mode = MODES[item[4]] || {
        text: item[3] || "",
        foot: "",
        duelists: [],
        tone: "purple",
      };
      return `<button class="online-mode tone-line-${mode.tone}" data-menu="${index}"><span class="online-art">${art(mode.duelists)}</span><i class="tone-${mode.tone}">${glyph(item[4])}</i><span class="online-text"><b>${text(item[0])}</b><small>${text(mode.text)}</small></span>${mode.foot ? `<em>${text(mode.foot)}</em>` : ""}<svg class="online-next" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`;
    };
  return `<header><h1>${text("Online")}</h1><button class="online-back" data-menu="${back}" aria-label="${text(menu[back][0])}" title="${text(menu[back][0])}">${glyph("main-menu")}<span>${text(menu[back][0])}</span></button></header><div class="online-cover" aria-hidden="true">${art(COVER)}</div><nav class="title-menu">${menu.map((item, index) => (index === back ? "" : card(item, index))).join("")}</nav>`;
}

/** Moves the keyboard focus through the menu's buttons, wrapping around (title hotkeys). */
export function stepTitleFocus(root, direction) {
  const buttons = [...root.querySelectorAll(".title-menu [data-menu]")];
  if (!buttons.length) return;
  const at = buttons.indexOf(document.activeElement),
    next = at < 0 ? (direction > 0 ? 0 : -1) : at + direction;
  buttons.at(next % buttons.length).focus();
}
