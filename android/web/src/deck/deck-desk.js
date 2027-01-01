// The deck editors as the approved mockup (user, 2026-12-31): on phones the Deck and the Collection are two tabs, on
// wide screens two columns; the filters open from one button; a panel shows the card in hand with the button that adds it
// or takes it out. The solo editor (mobile.js) and the Tag, Draft and Collector ones (shared-desk.js) draw their page as
// before and call mountDeckDesk, which gathers its parts, so ids and classes stay for mods; refreshDeckDesk follows a
// change of the deck. Placed by styles/mobile/_58-deck-desk.scss.
import { isPartnerCopy } from "./deck-stacks.js";

const line = (path) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
// Glyphs from Lucide (ISC, assets/CREDITS.md).
const ICONS = {
  search: line("M21 21l-4.300-4.300M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16"),
  filters: line(
    "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h9M17 18h3M15 4v4M9 10v4M15 16v4",
  ),
  sort: line("M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4"),
  read: line(
    "M2 12c2.500-4.700 5.800-7 10-7s7.500 2.300 10 7c-2.500 4.700-5.800 7-10 7s-7.500-2.300-10-7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  ),
  back: line("M19 12H5M12 19l-7-7 7-7"),
  done: line("M20 6L9 17l-5-5"),
  add: line("M12 5v14M5 12h14"),
  remove: line("M5 12h14"),
  duel: line(
    "M14.500 17.500L3 6V3h3l11.500 11.500M13 19l6-6M16 16l4 4M19 21l2-2M14.500 6.500L18 3h3v3l-3.500 3.500M5 14l4 4M7 17l-3 3M3 19l2 2",
  ),
};

let filtersOpen = false,
  // The pool index of the card in the panel, and the side it was picked from ("deck" or "collection").
  shown = null,
  // The editor the panel's card belongs to.
  owner = null;

const CARDS = ".cardbtn:is([data-pick],[data-index])";
const indexOf = (tile) => Number(tile.dataset.pick ?? tile.dataset.index);

// What the panel's button does: take a copy out when the card came from the Deck and one is still there, else add one.
export function deskMove({ from, inDeck, outside }) {
  if (from === "deck") return inDeck ? "remove" : outside ? "add" : null;
  return outside ? "add" : inDeck ? "remove" : null;
}

// Copies of pool card `index` in and out of the deck. A misprinted copy counts alone, as in the stacks.
export function deskCopies(run, index) {
  const id = run.pool[index],
    odd = (i) => run.card_mods?.[i] !== undefined,
    chosen = new Set(run.selected);
  let inDeck = 0,
    outside = 0;
  // A Tag teammate's card can't be moved, only asked for with a tap on its tile (partner-cards.js).
  if (isPartnerCopy(run, index)) return { inDeck, outside };
  run.pool.forEach((other, i) => {
    if (isPartnerCopy(run, i)) return;
    if (other !== id || (odd(index) || odd(i) ? i !== index : false)) return;
    if (chosen.has(i)) inDeck++;
    else outside++;
  });
  return { inDeck, outside };
}

const sideOf = (tile, run) =>
  tile.closest(".collection-pane")
    ? "collection"
    : tile.closest(".deck-split-pane") || run.selected.includes(indexOf(tile))
      ? "deck"
      : "collection";

// `desk`: { run(), locked, picture(index), title(index), brief(index), facts(index), showsStats, move(index, op), inspect(index),
// pane, setPane(status), fresh } and, for the shared editors, { key, heading, labels: {in, out, next, fill}, sections:
// [{key, label, count, active}], setSection(key) }. An editor with every card at hand (cpu-deck-editor.js) also gives
// copies(index) and outside(), the number of cards in its Collection.
export function mountDeckDesk(page, desk) {
  const header = page?.querySelector(":scope>header"),
    body = page?.querySelector(".draft-scroll"),
    more = body?.querySelector(".deck-sort-row,.deck-filter-row");
  if (!header || !more) return;
  if (owner !== desk.key) {
    owner = desk.key;
    shown = null;
  }
  const names = {
    in: "Deck",
    out: "Collection",
    next: "Next duel",
    fill: "Add cards",
    ...desk.labels,
  };
  const find = (selector) => page.querySelector(selector);
  page.classList.add("deck-desk");
  page.classList.toggle("desk-split", !!find(".deck-split"));
  page.dataset.pane = desk.pane;
  page.classList.toggle("shows-stats", desk.showsStats);
  if (desk.heading || !desk.locked)
    header.querySelector("h2").textContent = desk.heading || "Edit deck";

  const search = document.createElement("div");
  search.className = "desk-find";
  search.innerHTML = `<label class="desk-search">${ICONS.search}</label><button type="button" class="desk-filters" aria-label="Filters" title="Filters">${ICONS.filters}</button><label class="desk-sort" title="Sort cards">${ICONS.sort}</label>`;
  search
    .querySelector(".desk-search")
    .append(
      find(".deck-bar-search"),
      find('.deck-bar-clear [data-deck-bar="clear-q"]'),
    );
  search.querySelector(".desk-sort").append(find("[data-draft-sort]"));
  const toggle = search.querySelector(".desk-filters"),
    active = page.querySelectorAll(".deck-bar-box.on").length;
  if (active)
    toggle.insertAdjacentHTML("beforeend", `<b data-no-i18n>${active}</b>`);
  const showFilters = (open) => {
    filtersOpen = open;
    page.classList.toggle("filters-open", open);
    toggle.setAttribute("aria-expanded", open);
  };
  toggle.addEventListener("click", () => showFilters(!filtersOpen));
  showFilters(filtersOpen);

  more.classList.add("desk-more");
  // Wide screens draw the filter boxes in this row already.
  if (!more.querySelector(".deck-bar"))
    more.prepend(find(".deck-bar"), find(".deck-bar-clear-all"));
  find(".deck-bar-row")?.remove();
  const types = find(".deck-quick-types"),
    tabs = document.createElement("div");
  tabs.className = "desk-tabs";
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Deck status");
  tabs.innerHTML = `<button type="button" data-pane="In"><span>${names.in}</span> <b data-no-i18n></b></button><button type="button" data-pane="Out"><span>${names.out}</span> <b data-no-i18n></b>${desk.fresh ? '<i aria-hidden="true"></i>' : ""}</button>`;
  tabs.addEventListener("click", (event) => {
    const pane = event.target.closest("[data-pane]")?.dataset.pane;
    if (pane) desk.setPane(pane);
    const section = event.target.closest("[data-section]")?.dataset.section;
    if (section) desk.setSection(section);
  });
  for (const button of tabs.children)
    button.setAttribute("aria-pressed", button.dataset.pane === desk.pane);
  body.prepend(tabs, search, types, more, find(".draft-count"));
  if (desk.sections) mountSections(page, tabs, desk);
  const rest = page.querySelector(".collection-pane>h3");
  if (desk.labels?.out && rest) rest.firstChild.data = `${names.out} `;
  const mine = page.querySelector(".deck-pane>h3");
  if (desk.labels?.in && mine) mine.firstChild.data = `${names.in} `;

  const go = document.createElement("nav");
  go.className = "desk-go";
  const back = find(
      '.deck-shop-button,[data-do="reward-return"],.tag-trade-vote,.cde-test,[data-collector="reset-siding"]',
    ),
    next = find(".deck-count-arrow,.collector-unready");
  if (back) go.append(back);
  if (next.matches(".deck-count-arrow"))
    next.insertAdjacentHTML(
      "afterbegin",
      `${ICONS[names.icon || "duel"]}<span class="desk-next">${names.next}</span><span class="desk-fill">${names.fill}</span>`,
    );
  go.append(next);
  page.append(go);

  const panel = document.createElement("aside");
  panel.className = "desk-card";
  panel.innerHTML = `<img alt=""><div class="desk-brief"><b></b><small></small></div><div class="desk-facts"></div><p class="desk-copies"></p><button type="button" class="desk-read" aria-label="Card details" title="Card details">${ICONS.read}</button><button type="button" class="desk-move"></button>`;
  panel.querySelector(".desk-read").addEventListener("click", () => {
    if (shown) desk.inspect(shown.index);
  });
  panel.querySelector(".desk-move").addEventListener("click", (event) => {
    const op = event.currentTarget.dataset.op;
    if (shown && op) desk.move(shown.index, op);
  });
  body.append(panel);
  // A mouse shows the card it is on, instead of the floating details.
  page.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse" || event.buttons) return;
    const tile = event.target.closest(CARDS);
    if (tile) showDeskCard(page, desk, tile);
  });
  refreshDeckDesk(page, desk);
}

// An editor with a Side Deck: its sections come first among the tabs, each opening its own cards; on wide screens the
// tabs stand in the header.
function mountSections(page, tabs, desk) {
  const deck = tabs.querySelector('[data-pane="In"]'),
    pressed = deck.getAttribute("aria-pressed") === "true",
    split = page.classList.contains("desk-split");
  deck.hidden = true;
  deck.insertAdjacentHTML(
    "beforebegin",
    desk.sections
      .map(
        ({ key, label, count, active }) =>
          `<button type="button" data-section="${key}" aria-pressed="${active && (pressed || split)}"><span>${label}</span> <b data-no-i18n>${count}</b></button>`,
      )
      .join(""),
  );
  if (split) page.querySelector(":scope>header h2").after(tabs);
}

// Puts a tile's card in the panel. Returns false when it was there already.
export function showDeskCard(page, desk, tile) {
  const run = desk.run(),
    index = indexOf(tile),
    from = sideOf(tile, run);
  const same =
    shown &&
    run.pool[shown.index] === run.pool[index] &&
    shown.from === from &&
    (run.card_mods?.[index] === undefined || shown.index === index);
  if (same) return false;
  shown = { index, from, id: run.pool[index] };
  refreshDeckDesk(page, desk);
  return true;
}

// Counts, the panel and the mark on the panel's card, after the deck or the panel's card changed.
export function refreshDeckDesk(page, desk) {
  const panel = page?.querySelector(".desk-card");
  if (!panel) return;
  const run = desk.run();
  const count = (pane) =>
    page.querySelector(`.desk-tabs [data-pane="${pane}"] b`);
  // The Extra Deck has its own count, over its cards.
  count("In").textContent = desk.isExtra
    ? run.selected.filter((index) => !desk.isExtra(index)).length
    : run.selected.length;
  count("Out").textContent =
    desk.outside?.() ?? run.pool.length - run.selected.length;
  // A new run, or a card that left the pool: start from the first card on the page.
  if (!shown || run.pool[shown.index] !== shown.id) {
    const first = page.querySelector(CARDS);
    shown = first
      ? {
          index: indexOf(first),
          from: sideOf(first, run),
          id: run.pool[indexOf(first)],
        }
      : null;
  }
  panel.hidden = !shown;
  if (!shown) return;
  const { index, from } = shown,
    copies = desk.copies?.(index) || deskCopies(run, index),
    op = desk.locked ? null : deskMove({ from, ...copies });
  if (panel.dataset.index !== String(index)) {
    panel.dataset.index = index;
    panel.querySelector("img").src = desk.picture(index);
    panel.querySelector(".desk-brief b").textContent = desk.title(index);
    panel.querySelector(".desk-brief small").textContent = desk.brief(index);
    panel.querySelector(".desk-facts").innerHTML = desk.facts(index);
    panel.querySelector(".desk-facts").scrollTop = 0;
  }
  panel.querySelector(".desk-copies").textContent = isPartnerCopy(run, index)
    ? "Partner’s Card"
    : desk.copies
      ? `${copies.inDeck} / ${copies.inDeck + copies.outside} in deck`
      : `${copies.inDeck + copies.outside} owned · ${copies.inDeck} ${desk.labels?.held || "in deck"}`;
  const button = panel.querySelector(".desk-move");
  button.hidden = !op;
  if (op && button.dataset.op !== op) {
    button.dataset.op = op;
    button.innerHTML = `${ICONS[op]}<span class="desk-long">${op === "add" ? desk.labels?.add || "Add to deck" : desk.labels?.remove || "Remove from deck"}</span><span class="desk-short">${op === "add" ? "Add" : "Remove"}</span>`;
  }
  const odd = run.card_mods?.[index] !== undefined;
  for (const tile of page.querySelectorAll(CARDS)) {
    const at = indexOf(tile);
    tile.classList.toggle(
      "desk-shown",
      odd
        ? at === index
        : run.pool[at] === shown.id &&
            run.card_mods?.[at] === undefined &&
            (!page.classList.contains("desk-split") ||
              sideOf(tile, run) === from),
    );
  }
}
