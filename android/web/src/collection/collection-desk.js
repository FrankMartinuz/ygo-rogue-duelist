// The Collection as the approved mockups 30-38 (user, 2026-12-31): eight sections with an icon each, always on show (a
// 4x2 grid on phones, a column at the left on wide screens), one line with the search and what filters and sorts, and a
// panel with the card or relic in hand. mobile.js draws the pages with these parts; styles/mobile/_67-collection.scss
// places them. Ids, classes and data attributes stay for mods.
const line = (path) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
// Glyphs from Lucide (ISC, assets/CREDITS.md).
export const COLLECTION_ICONS = {
  cards: line(
    "M8 7l9-2 3 14-9 2zM8 7L4 9l3.500 9 3-1M13 9.500l1 1.500M15.500 16l-1-1.500",
  ),
  packs: line(
    "M21 8v8l-9 5-9-5V8l9-5zM3.300 7.500L12 12.500l8.700-5M12 21.500v-9M7.500 5.500l9 5",
  ),
  relics: line("M6 3h12l4 6-10 13L2 9zM11 3L8 9l4 13 4-13-3-6M2 9h20"),
  decks: line("M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"),
  history: line("M3 12a9 9 0 1 0 3-6.700L3 8M3 3v5h5M12 7v5l4 2"),
  replays: line("M6 3l14 9-14 9z"),
  collectors: line("M3 6l4 5 5-7 5 7 4-5-2 12H5zM5 21h14"),
  achievements: line(
    "M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4M12 15v4M8 21h8M9 19h6",
  ),
  search: line("M21 21l-4.300-4.300M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16"),
  filters: line(
    "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h9M17 18h3M15 4v4M9 10v4M15 16v4",
  ),
  sort: line("M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4"),
  star: line(
    "M12 3l2.700 5.700 6.300.900-4.500 4.400 1 6.200L12 17.300l-5.500 2.900 1-6.200L3 9.600l6.300-.900z",
  ),
  read: line(
    "M2 12c2.500-4.700 5.800-7 10-7s7.500 2.300 10 7c-2.500 4.700-5.800 7-10 7s-7.500-2.300-10-7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  ),
  add: line("M12 5v14M5 12h14"),
  edit: line("M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z"),
  remove: line("M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v5M14 11v5"),
  folder: line("M3 6h6l2 3h10v10H3zM3 9V5"),
  down: line("M6 9l6 6 6-6"),
  done: line("M5 12.500l4.500 4.500L19 7"),
};

/** The sections. tabs: [kind, full name, short name for the phone's tiles]. */
export const collectionNav = (tabs, active) =>
  `<nav class="collection-nav collection-tabs" aria-label="Collection">${tabs
    .map(
      ([kind, name, short = name]) =>
        `<button class="${kind === active ? "primary" : ""}" data-do="collection-kind" data-kind="${kind}" aria-label="${name}"${kind === active ? ' aria-current="page"' : ""}>${COLLECTION_ICONS[kind] || ""}<span class="tab-full">${name}</span><span class="tab-short">${short}</span></button>`,
    )
    .join("")}</nav>`;

/** A native drop-down behind an icon button: the phone opens its own list. `on`: something is chosen. */
export const iconPick = (icon, label, select, on = false) =>
  `<label class="collection-pick${on ? " on" : ""}" title="${label}">${COLLECTION_ICONS[icon]}${select}</label>`;

/** "34 / 2144 ▬▬── registered". */
export const progressLine = (done, total, label) =>
  `<div class="collection-progress registration-progress"><b data-no-i18n>${done} / ${total}</b><progress max="${Math.max(1, total)}" value="${done}"></progress><span>${label}</span></div>`;

/** A row of choices that filters the page. choices: [value, label]; attr: the data attribute with the value. */
export const kindTabs = (choices, attr, current, label) =>
  `<div class="collection-kinds" role="group" aria-label="${label}">${choices.map(([value, text]) => `<button type="button" ${attr}="${value}" aria-pressed="${value === current}">${text}</button>`).join("")}</div>`;

let filtersOpen = false;
/** The button that folds the filters away, with how many are set. */
export const filterToggle = (active) =>
  `<button type="button" class="collection-pick" data-collection-filters aria-expanded="${filtersOpen}" aria-label="Filters" title="Filters">${COLLECTION_ICONS.filters}${active ? `<b data-no-i18n>${active}</b>` : ""}</button>`;
export const filterBox = (markup) =>
  `<div class="collection-more"${filtersOpen ? "" : " hidden"}>${markup}</div>`;

globalThis.document?.addEventListener?.("click", (event) => {
  const toggle = event.target.closest?.("[data-collection-filters]");
  if (!toggle) return;
  filtersOpen = !filtersOpen;
  toggle.setAttribute("aria-expanded", filtersOpen);
  toggle.closest(".collection-main").querySelector(".collection-more").hidden =
    !filtersOpen;
});

// What the panel showed last, per section, so a redrawn page keeps it.
const lastShown = {};
/**
 * The panel with the card or relic in hand. A mouse or the keyboard shows the tile it is on; on touch screens a tap shows
 * a relic and a second one opens it (`tapFirst`), cards open at once because phones leave the panel out.
 * section: its name in lastShown; tiles: selector of the tiles; idOf(tile); markup(id); open(id, tile).
 */
export function mountDetail(
  page,
  { section, tiles, idOf, markup, open, tapFirst },
) {
  const main = page?.querySelector(".collection-main"),
    list = main?.querySelector("[data-page-list]");
  if (!list) return;
  // An empty page (nothing found) has no panel.
  const last = lastShown[section];
  if (!list.querySelector(tiles)) return;
  const panel = document.createElement("aside");
  panel.className = "collection-detail";
  main.classList.add("has-detail");
  main.insertBefore(panel, list.closest(".collection-body") || list);
  const tileOf = (id) =>
    [...list.querySelectorAll(tiles)].find((tile) => idOf(tile) === id);
  let shown = null;
  const show = (tile) => {
    const id = idOf(tile);
    if (id === shown) return false;
    tileOf(shown)?.classList.remove("in-hand");
    tile.classList.add("in-hand");
    shown = lastShown[section] = id;
    panel.innerHTML = `${markup(id)}<button type="button" class="detail-open" data-detail-open>${COLLECTION_ICONS.read}<span>Details</span></button>`;
    panel.scrollTop = 0;
    return true;
  };
  show(tileOf(last) || list.querySelector(tiles));
  list.addEventListener("pointerover", (event) => {
    const tile =
      event.pointerType === "mouse" &&
      !event.buttons &&
      event.target.closest(tiles);
    if (tile) show(tile);
  });
  list.addEventListener("focusin", (event) => {
    const tile = event.target.closest(tiles);
    if (tile?.matches(":focus-visible")) show(tile);
  });
  // Before mobile.js opens the tile: a first tap only puts it in the panel.
  if (tapFirst)
    list.addEventListener("click", (event) => {
      const tile = event.target.closest(tiles);
      if (tile && show(tile)) event.stopPropagation();
    });
  panel.addEventListener("click", (event) => {
    if (event.target.closest("[data-detail-open]")) open(shown, tileOf(shown));
  });
}
