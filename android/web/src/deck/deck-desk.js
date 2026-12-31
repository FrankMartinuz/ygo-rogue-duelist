// The solo deck editor as the approved mockup (user, 2026-12-31): on phones the Deck and the Collection are two tabs, on
// wide screens two columns; the filters open from one button; a panel shows the card in hand with the button that adds it
// or takes it out. mobile.js draws the editor as before and calls mountDeckDesk, which gathers its parts, so ids and
// classes stay for mods; refreshDeckDesk follows a change of the deck. Placed by styles/mobile/_58-deck-desk.scss.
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
  add: line("M12 5v14M5 12h14"),
  remove: line("M5 12h14"),
  duel: line(
    "M14.500 17.500L3 6V3h3l11.500 11.500M13 19l6-6M16 16l4 4M19 21l2-2M14.500 6.500L18 3h3v3l-3.500 3.500M5 14l4 4M7 17l-3 3M3 19l2 2",
  ),
};

let filtersOpen = false,
  // The pool index of the card in the panel, and the side it was picked from ("deck" or "collection").
  shown = null;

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
  run.pool.forEach((other, i) => {
    if (other !== id || (odd(index) || odd(i) ? i !== index : false)) return;
    if (chosen.has(i)) inDeck++;
    else outside++;
  });
  return { inDeck, outside };
}

const sideOf = (tile, run) =>
  tile.closest(".collection-pane")
    ? "collection"
    : tile.closest(".deck-split-pane") ||
        run.selected.includes(Number(tile.dataset.pick))
      ? "deck"
      : "collection";

// `desk`: { run(), locked, picture(index), title(index), brief(index), facts(index), showsStats, move(index, op), inspect(index),
// pane, setPane(status), fresh } from mobile.js.
export function mountDeckDesk(page, desk) {
  const header = page?.querySelector(":scope>header"),
    body = page?.querySelector(".draft-scroll"),
    more = body?.querySelector(".deck-sort-row");
  if (!header || !more) return;
  const find = (selector) => page.querySelector(selector);
  page.classList.add("deck-desk");
  page.classList.toggle("desk-split", !!find(".deck-split"));
  page.dataset.pane = desk.pane;
  page.classList.toggle("shows-stats", desk.showsStats);
  if (!desk.locked) header.querySelector("h2").textContent = "Edit deck";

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
  const types = find(".deck-quick-types"),
    tabs = document.createElement("div");
  tabs.className = "desk-tabs";
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Deck status");
  tabs.innerHTML = `<button type="button" data-pane="In"><span>Deck</span> <b data-no-i18n></b></button><button type="button" data-pane="Out"><span>Collection</span> <b data-no-i18n></b>${desk.fresh ? '<i aria-hidden="true"></i>' : ""}</button>`;
  tabs.addEventListener("click", (event) => {
    const pane = event.target.closest("[data-pane]")?.dataset.pane;
    if (pane) desk.setPane(pane);
  });
  for (const button of tabs.children)
    button.setAttribute("aria-pressed", button.dataset.pane === desk.pane);
  body.prepend(tabs, search, types, more, find(".draft-count"));

  const go = document.createElement("nav");
  go.className = "desk-go";
  const back = find('.deck-shop-button,[data-do="reward-return"]'),
    next = find(".deck-count-arrow");
  if (back) go.append(back);
  next.insertAdjacentHTML(
    "afterbegin",
    `${ICONS.duel}<span class="desk-next">Next duel</span><span class="desk-fill">Add cards</span>`,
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
    const tile = event.target.closest(".cardbtn[data-pick]");
    if (tile) showDeskCard(page, desk, tile);
  });
  refreshDeckDesk(page, desk);
}

// Puts a tile's card in the panel. Returns false when it was there already.
export function showDeskCard(page, desk, tile) {
  const run = desk.run(),
    index = Number(tile.dataset.pick),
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
  const tabs = page.querySelectorAll(".desk-tabs b");
  tabs[0].textContent = run.selected.length;
  tabs[1].textContent = run.pool.length - run.selected.length;
  // A new run, or a card that left the pool: start from the first card on the page.
  if (!shown || run.pool[shown.index] !== shown.id) {
    const first = page.querySelector(".cardbtn[data-pick]");
    shown = first
      ? {
          index: Number(first.dataset.pick),
          from: sideOf(first, run),
          id: run.pool[Number(first.dataset.pick)],
        }
      : null;
  }
  panel.hidden = !shown;
  if (!shown) return;
  const { index, from } = shown,
    copies = deskCopies(run, index),
    op = desk.locked ? null : deskMove({ from, ...copies });
  if (panel.dataset.index !== String(index)) {
    panel.dataset.index = index;
    panel.querySelector("img").src = desk.picture(index);
    panel.querySelector(".desk-brief b").textContent = desk.title(index);
    panel.querySelector(".desk-brief small").textContent = desk.brief(index);
    panel.querySelector(".desk-facts").innerHTML = desk.facts(index);
    panel.querySelector(".desk-facts").scrollTop = 0;
  }
  panel.querySelector(".desk-copies").textContent =
    `${copies.inDeck + copies.outside} owned · ${copies.inDeck} in deck`;
  const button = panel.querySelector(".desk-move");
  button.hidden = !op;
  if (op && button.dataset.op !== op) {
    button.dataset.op = op;
    button.innerHTML = `${ICONS[op]}<span class="desk-long">${op === "add" ? "Add to deck" : "Remove from deck"}</span><span class="desk-short">${op === "add" ? "Add" : "Remove"}</span>`;
  }
  const odd = run.card_mods?.[index] !== undefined;
  for (const tile of page.querySelectorAll(".cardbtn[data-pick]")) {
    const at = Number(tile.dataset.pick);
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
