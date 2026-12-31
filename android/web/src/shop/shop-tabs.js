// The shop in three tabs, Cards, Packs and Relics (mockup approved 2026-12-31), with the last ticked item and the cart
// beside the buttons. The solo shop (mobile.js) and the Tag shop (tag-ui.js) call mountShopTabs after they draw, and
// refreshShopTabs when a tick changes. A shop that sells only relics opens on them, without tabs. Everything is read from the shop's own markup, and styles/mobile/_55-shop-tabs.scss places it, so mods
// find every part where it was.
const TABS = [
  ["cards", "Cards"],
  ["packs", "Packs"],
  ["relics", "Relics"],
];
const line = (path) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
// Glyphs from Lucide (ISC, assets/CREDITS.md) and the header's card icon.
const ICONS = {
  cards: line("M8 3h10v14H8zM5 6v14h10"),
  packs: line(
    "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3M12 12l8-4.5M12 12v9M12 12L4 7.5",
  ),
  relics: line("M6 4h12l4 6-10 11L2 10zM2 10h20"),
  read: line(
    "M2 12c2.500-4.700 5.800-7 10-7s7.500 2.300 10 7c-2.500 4.700-5.800 7-10 7s-7.500-2.300-10-7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  ),
  buy: line(
    "M8 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2M19 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2M2 3h3l2.500 12H19l2-8H6",
  ),
  reroll: line(
    "M20 11A8 8 0 0 0 5 7L3 9M3 4v5h5M4 13a8 8 0 0 0 15 4l2-2M21 20v-5h-5",
  ),
};

let tab = "cards",
  visit = null,
  // How far the open tab was scrolled: a Tag shop is drawn again at every tick.
  scrolled = 0,
  lastItem = null;

const itemOf = (page, index) =>
  page
    .querySelector(`.shop-layout [data-shop-item="${index}"]`)
    ?.closest(".shop-product");
const chosenItems = (page) => [
  // In Tag the teammate's picks are paid together with the player's own.
  ...page.querySelectorAll(
    ".shop-layout .shop-product:is(.chosen,.teammate-pick)",
  ),
];
const indexOf = (item) =>
  item.querySelector("[data-shop-item]").dataset.shopItem;
const nameOf = (item) =>
  item.querySelector(".product-name")?.textContent.trim() || "";

export function showShopTab(page, next) {
  tab = next;
  page.dataset.shopTab = next;
  for (const button of page.querySelectorAll(".shop-tabs button"))
    button.setAttribute("aria-pressed", button.dataset.tab === next);
  page.querySelector(".shop-layout").scrollTop = scrolled = 0;
}

// The item ticked last (or the newest one still ticked) and the list of what is ticked.
export function refreshShopTabs(page) {
  const detail = page?.querySelector(".shop-detail");
  if (!detail) return;
  const chosen = chosenItems(page),
    shown =
      (lastItem !== null && itemOf(page, lastItem)) || chosen.at(-1) || null;
  detail.hidden = !shown;
  if (shown) {
    const picture = detail.querySelector("img");
    picture.src = shown.querySelector(".product-art>img").getAttribute("src");
    picture.className = shown.closest(".shelf") ? "card-picture" : "";
    detail.querySelector("b").textContent = nameOf(shown);
    detail.querySelector("small").textContent =
      shown.querySelector(".product-text")?.textContent || "";
    detail.querySelector("button").dataset.index = indexOf(shown);
  }
  const cart = page.querySelector(".shop-cart");
  cart.hidden = !chosen.length;
  cart.querySelector("ul").replaceChildren(
    ...chosen.map((item) => {
      const row = document.createElement("li"),
        name = document.createElement("span"),
        price = item.querySelector(".price-badge").cloneNode(true);
      name.textContent = nameOf(item);
      const partner = item.querySelector(".tag-cart-badge>img");
      if (partner) name.prepend(partner.cloneNode());
      price.className = "cart-price";
      row.append(name, price);
      return row;
    }),
  );
  const count = page.querySelector(".shop-buy .buy-count");
  count.textContent = chosen.length || "";
}

// key: this visit to the shop; a new one opens on the cards.
export function mountShopTabs(page, key) {
  const header = page?.querySelector(":scope>header"),
    counter = page?.querySelector(".shop-counter");
  if (!header || !counter) return;
  if (visit !== key) {
    visit = key;
    tab = "cards";
    lastItem = null;
    scrolled = 0;
  }
  page.classList.add("has-shop-tabs");
  header.querySelector("h2").textContent = "Shop";
  const goods = page.querySelector(".shop-stock"),
    tabs = TABS.filter(([name]) =>
      name === "relics" ? page.querySelector("aside>.relics") : goods,
    ),
    nav = document.createElement("nav");
  nav.className = "shop-tabs";
  nav.innerHTML = tabs
    .map(
      ([name, label]) =>
        `<button type="button" data-tab="${name}">${ICONS[name]}<span>${label}</span></button>`,
    )
    .join("");
  nav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tab]");
    if (button) showShopTab(page, button.dataset.tab);
  });
  if (tabs.length > 1) header.querySelector("h2").after(nav);
  const turn = header.querySelector(".tag-shop-turn");
  if (turn) header.append(turn);
  header
    .querySelector(".tools")
    .prepend(counter.querySelector(".shop-balance"));
  counter.insertAdjacentHTML(
    "afterbegin",
    `<div class="shop-detail" hidden><img alt=""><span><b></b><small></small></span><button type="button" ${turn ? 'data-tag="item"' : 'data-do="item-info"'} aria-label="Details">${ICONS.read}</button></div><section class="shop-cart" hidden><ul></ul></section>`,
  );
  const buy = counter.querySelector(".shop-buy");
  buy.insertAdjacentHTML("afterbegin", ICONS.buy);
  buy
    .querySelector("b")
    .insertAdjacentHTML("afterend", '<i class="buy-count"></i>');
  counter
    .querySelector(".shop-reroll-counter")
    ?.insertAdjacentHTML("afterbegin", ICONS.reroll);
  // Capture: the shop's gestures answer the press after this.
  page.addEventListener(
    "pointerdown",
    (event) => {
      const item = event.target.closest(".shop-layout [data-shop-item]");
      if (item) lastItem = item.dataset.shopItem;
    },
    true,
  );
  const layout = page.querySelector(".shop-layout"),
    place = scrolled;
  showShopTab(
    page,
    tabs.some(([name]) => name === tab) ? tab : tabs[0]?.[0] || "relics",
  );
  layout.scrollTop = scrolled = place;
  layout.addEventListener("scroll", () => (scrolled = layout.scrollTop), {
    passive: true,
  });
  refreshShopTabs(page);
}
