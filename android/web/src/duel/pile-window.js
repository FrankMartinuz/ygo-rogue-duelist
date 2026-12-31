// The window of a Graveyard or of the banished cards (mockup of 2026-12-31): tabs lead to the other piles, a tap chooses a
// card and shows its text under the grid, a second tap (or its eye) opens the card's own window.
// mobile.js draws the cards and their actions (showPile); looks: styles/mobile/_64-duel-windows.scss.
import { tabsMarkup } from "../ui/window-tabs.js";
import { duelGlyph } from "./duel-panel.js";

// The four piles both players may read, as [player, kind].
const PILES = [
  [0, "grave"],
  [1, "grave"],
  [0, "banished"],
  [1, "banished"],
];
const NAMES = { grave: "Graveyard", banished: "Banished" };

/** The tabs over the cards; count(player, kind) tells how many cards a pile holds. */
export const pileTabs = (player, kind, count) =>
  tabsMarkup(
    PILES.map(([owner, pile]) => [
      `${owner},${pile}`,
      `<small>${owner ? "Opponent" : "You"}</small><b>${NAMES[pile]} <i>${count(owner, pile)}</i></b>`,
    ]),
    "data-pile-tab",
    `${player},${kind}`,
    "Piles",
  );

/**
 * Makes the open window's cards choosable. facts(id) gives { name, line, stats, text } of a card and picture(id) its image;
 * open(player, kind) shows another pile.
 */
export function mountPileWindow(root, { facts, picture, open, esc }) {
  const body = root.querySelector(".window-body"),
    detail = body?.querySelector(".pile-detail");
  if (!detail) return;
  let chosen = null;
  const choose = (card) => {
    const cell = card.parentElement,
      id = card.dataset.inspect,
      { name, line, stats, text } = facts(Number(id));
    chosen?.classList.remove("chosen");
    (chosen = card).classList.add("chosen");
    detail.hidden = false;
    detail.innerHTML = `<header><img src="${picture(id)}" alt=""><span><b>${esc(name)}</b><small>${esc(line)}</small>${stats ? `<strong>${esc(stats)}</strong>` : ""}</span><button type="button" class="pile-read" aria-label="Details" title="Details">${duelGlyph("read")}</button></header><p>${esc(text)}</p><div class="pile-detail-actions"></div>`;
    // A second set of the card's own buttons: the grid keeps its own for a controller and for mods.
    detail
      .querySelector(".pile-detail-actions")
      .append(
        ...[...cell.querySelectorAll('[data-do="pile-action"]')].map((b) =>
          b.cloneNode(true),
        ),
      );
    detail.querySelector(".pile-read").onclick = () => card.click();
  };
  body.addEventListener(
    "click",
    (event) => {
      const tab = event.target.closest("[data-pile-tab]");
      if (tab) {
        const [player, kind] = tab.dataset.pileTab.split(",");
        event.stopPropagation();
        open(Number(player), kind);
        return;
      }
      const card = event.target.closest(".pile-pictures [data-inspect]");
      if (!card || card === chosen) return;
      event.stopPropagation();
      event.preventDefault();
      choose(card);
    },
    true,
  );
  const first = body.querySelector(".pile-pictures [data-inspect]");
  if (first) choose(first);
}
