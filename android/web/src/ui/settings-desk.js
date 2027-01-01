// The Settings screen as the approved mockups 41-49 (user, 2026-12-31): eight sections with an icon each, always on
// show (a 4x2 grid on phones, a column at the left on wide screens), the settings of a tab in boxes of related rows, and
// rows with a coloured tile for what opens something. mobile.js draws the tabs with these parts;
// styles/mobile/_68-settings.scss places them. Ids, classes and data attributes stay for mods.
const line = (path) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
// Glyphs from Lucide (ISC, assets/CREDITS.md).
export const SETTINGS_ICONS = {
  sound: line(
    "M11 5L6 9H2v6h4l5 4zM15.500 8.500a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14",
  ),
  gameplay: line(
    "M7 6h10a5 5 0 0 1 5 5l.500 5a2.500 2.500 0 0 1-4.500 1.500L16 15H8l-2 2.500A2.500 2.500 0 0 1 1.500 16L2 11a5 5 0 0 1 5-5M6 11h4M8 9v4M15 12h.010M18 10h.010",
  ),
  display: line(
    "M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1M11 18h2",
  ),
  effects: line(
    "M10 5l1.800 5.200L17 12l-5.200 1.800L10 19l-1.800-5.200L3 12l5.200-1.800zM19 3v4M17 5h4M19 17v4M17 19h4",
  ),
  hotkeys: line(
    "M2 6h20v12H2zM6 10h.010M10 10h.010M14 10h.010M18 10h.010M7 14h10",
  ),
  devices: line("M18 8V4H2v12h8M2 20h8M14 8h8v13h-8zM17.500 18h1"),
  replays: line("M6 3l14 9-14 9z"),
  about: line("M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 11v5M12 8h.010"),
  link: line("M5 2h9v6M5 2v20h9v-5M8 18h3M13 12h8M18 9l3 3-3 3"),
  cloud: line(
    "M7 18a5 5 0 1 1 .900-9.900A6 6 0 0 1 19 10a4 4 0 0 1-1 8M12 21v-9M9 15l3-3 3 3",
  ),
  key: line(
    "M8 11a5 5 0 1 0 0 10 5 5 0 0 0 0-10M11.500 12.500L21 3M17 7l3 3M14 10l2 2",
  ),
  file: line("M14 2H5v20h14V7zM14 2v5h5M12 18v-6M9 15l3-3 3 3"),
  update: line("M12 3v12M7 10l5 5 5-5M4 21h16"),
  remove: line("M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v5M14 11v5"),
  lesson: line(
    "M12 4l11 5-11 5L1 9zM6 11.500V17c3.500 2.500 8.500 2.500 12 0v-5.500M23 9v6",
  ),
  topics: line(
    "M12 7v14M3 4h5a4 4 0 0 1 4 3 4 4 0 0 1 4-3h5v14h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3H3z",
  ),
  notes: line("M4 3h16v18H4zM8 8h8M8 12h8M8 16h5"),
  credits: line(
    "M12 21L4 13a5 5 0 0 1 0-7.500 5 5 0 0 1 7 0l1 1 1-1a5 5 0 0 1 7 0 5 5 0 0 1 0 7.500z",
  ),
  advanced: line(
    "M14.500 6.500a5 5 0 0 1 6.500-3l-3 3 .500 2.500 2.500.500 3-3M21 9.500a5 5 0 0 1-6.500 3L6 21a2.100 2.100 0 0 1-3-3l8.500-8.500a5 5 0 0 1 3-6",
  ),
  help: line(
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M9 9a3 3 0 0 1 6 1c0 2-3 3-3 3M12 17h.010",
  ),
  next: line("M9 6l6 6-6 6"),
  back: line("M15 6l-6 6 6 6"),
  copy: line("M9 9h12v12H9zM5 15H3V3h12v2"),
  shared: line(
    "M3 12a9 9 0 0 1 15-6.700L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.700L3 16M3 21v-5h5",
  ),
  zip: line("M14 2H5v20h14V7zM14 2v5h5M10 6h2M10 10h2M10 14h2v4h-2z"),
  duel: line(
    "M14.500 17.500L3 6V3h3l11.500 11.500M13 19l6-6M16 16l4 4M14.500 6.500L18 3h3v3l-3.500 3.500M5 14l4 4M7 17l-3 3",
  ),
  win: line(
    "M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4M12 15v4M8 21h8",
  ),
  read: line(
    "M2 12c2.500-4.700 5.800-7 10-7s7.500 2.300 10 7c-2.500 4.700-5.800 7-10 7s-7.500-2.300-10-7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  ),
  cards: line("M8 7l9-2 3 14-9 2zM8 7L4 9l3.500 9 3-1"),
  people: line(
    "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3.500a4 4 0 0 1 0 7M19 15.500a4 4 0 0 1 3 3.500v2",
  ),
  shop: line("M4 8h16l-1.500 13h-13zM8 8a4 4 0 0 1 8 0"),
  relic: line("M6 3h12l4 6-10 13L2 9zM2 9h20"),
  chain: line(
    "M10 13a5 5 0 0 0 7.500.500l3-3a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7.500-.500l-3 3a5 5 0 0 0 7 7L12 19",
  ),
};

/** The sections. tabs: [key, full name, short name for the phone's tiles]. */
export const settingsNav = (tabs, active) =>
  `<nav class="settings-tabs" role="tablist" aria-label="Settings sections">${tabs
    .map(
      ([key, name, short = name]) =>
        `<button role="tab" data-do="settings-tab" data-tab="${key}" aria-selected="${key === active}" aria-label="${name}" class="${key === active ? "active" : ""}">${SETTINGS_ICONS[key] || ""}<span class="tab-full">${name}</span><span class="tab-short">${short}</span></button>`,
    )
    .join("")}</nav>`;

// What every row with a tile starts with. tone: a colour of the palette (blue, purple, red).
const rowHead = (icon, title, text, tone) =>
  `<span class="desk-tile ${tone}">${SETTINGS_ICONS[icon]}</span><span class="set-text"><b>${title}</b>${text ? `<small>${text}</small>` : ""}</span>`;

/** A coloured square with an icon. */
export const deskTile = (icon, tone = "blue") =>
  `<span class="desk-tile ${tone}">${SETTINGS_ICONS[icon]}</span>`;

/** A row that opens something. action: the data-do it runs. */
export const deskRow = ({ icon, title, text = "", action, tone = "blue" }) =>
  `<button type="button" class="desk-row" data-do="${action}">${rowHead(icon, title, text, tone)}${SETTINGS_ICONS.next}</button>`;

/** A row that unfolds its content. */
export const deskFold = (
  { icon, title, text = "", tone = "blue", cls = "" },
  content,
) =>
  `<details class="set-group desk-fold ${cls}"><summary class="desk-row">${rowHead(icon, title, text, tone)}${SETTINGS_ICONS.next}</summary><div class="desk-fold-body">${content}</div></details>`;

// Which rows share a box, tab by tab: selectors of the control in the row, in the order they are shown. What no line
// names (a new setting, a mod's) keeps its place in a box of its own at the end.
const effect = (key) => `[data-visual-effect="${key}"]`;
const GROUPS = {
  sound: [
    ["[data-mute-all]"],
    ["#master"],
    ["#music", '[data-do="screen-music-roster"]', '[data-do="music-roster"]'],
    ["#sound", "#voice", "#menu"],
  ],
  gameplay: [
    ["[data-faster-animations]", "[data-skip-packs]", "[data-auto-toss]"],
    [
      "[data-hold-read]",
      "[data-double-play]",
      "[data-deck-stacks]",
      "[data-shared-marks]",
    ],
    [
      "[data-explain-actions]",
      "[data-explain-prompts]",
      "[data-auto-pick-single]",
      "[data-auto-placement]",
    ],
    ["#manual-response-window", "#cpu-delay", "[data-legacy-chain]"],
    [
      "[data-pause-hidden]",
      "[data-online-chat-setting]",
      "[data-pad-input]",
      "[data-pad-legend]",
    ],
  ],
  display: [
    ['[data-do="language"]', "#text-size", "#ui-scale"],
    [
      "#deck-columns",
      "[data-deck-split-toggle]",
      "[data-deck-traits-toggle]",
      "[data-japanese-names]",
    ],
    [
      "[data-phase-place]",
      "[data-orientation]",
      "[data-notch-space]",
      "[data-fullscreen]",
      "[data-dual-screen]",
    ],
    [
      "#fps-cap",
      "[data-performance-mode]",
      "[data-simple-backgrounds]",
      "[data-reduce-motion]",
      "[data-compatibility-mode]",
      "[data-preload-visuals]",
    ],
  ],
  effects: [
    [
      "[data-legacy-animations]",
      effect("flames"),
      effect("shake"),
      effect("impact"),
      effect("particles"),
      effect("vibration"),
    ],
    [
      effect("summon"),
      effect("cutins"),
      effect("chain"),
      effect("portrait"),
      effect("shiny"),
    ],
    [effect("finisher"), effect("lp"), effect("stat"), effect("warnings")],
    [effect("coins"), effect("coinText"), "[data-spin-effects]"],
    [effect("summonMusic"), effect("bossMusic"), effect("defeatTaunts")],
  ],
};

/** Puts the rows of a tab into boxes. pane: the drawn .settings-pane. */
export function groupRows(pane, tab) {
  const groups = GROUPS[tab];
  if (!groups) return;
  const rowOf = (selector) => {
    const control = pane.querySelector(selector);
    return control?.closest(".sound-line") || control?.closest(".set-row");
  };
  const box = (rows) => {
    const element = pane.ownerDocument.createElement("div");
    element.className = "set-box";
    element.append(...rows);
    return element;
  };
  const boxes = groups
    .map((selectors) => selectors.map(rowOf).filter(Boolean))
    .filter((rows) => rows.length)
    .map(box);
  // The example of the two sizes stays under them.
  const sizes = pane.querySelector(".size-settings"),
    example = sizes?.querySelector(".size-example");
  if (example) boxes[0].append(example);
  sizes?.remove();
  const rest = [...pane.querySelectorAll(".set-row, .sound-line")].filter(
    (row) => !row.parentElement.closest(".sound-line"),
  );
  pane.append(...boxes);
  if (rest.length) pane.append(box(rest));
}

// A slider's filled part: how far its knob is, for the style sheet.
const paintSlider = (slider) => {
  const low = Number(slider.min) || 0,
    high = Number(slider.max) || 100;
  slider.style.setProperty(
    "--fill",
    ((slider.value - low) / (high - low || 1)).toFixed(3),
  );
};
export const paintSliders = (root) =>
  root
    ?.querySelectorAll('.set-control input[type="range"]')
    .forEach(paintSlider);
for (const type of ["input", "change"])
  globalThis.document?.addEventListener?.(type, (event) => {
    // After the setting's own handler: Auto moves its slider itself.
    const root = event.target.closest?.(".settings-pane, .duel-settings");
    if (root) queueMicrotask(() => paintSliders(root));
  });
