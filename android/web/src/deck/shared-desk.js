// The Tag, Draft and Collector deck editors on the solo editor's desk (deck-desk.js): one layout, same gestures. Each UI
// draws its page with deck-editor-view.js, then calls mountSharedDesk with what is its own.
import { mountDeckDesk, showDeskCard } from "./deck-desk.js";
import {
  rememberDeckSort,
  DEFAULT_DECK_STATUS,
} from "./deck-sort-preference.js";
import {
  cardFacts,
  cardTypeLabel,
  displayCardText,
  addedArchetypeLines,
} from "../cards/card-inspection.js";
import { isPartnerCopy } from "./deck-stacks.js";
import { isExtraDeckCard } from "../engine/extra-deck.js";
import { deckStats, modifiedCard } from "../relics/feedback-ui.js";

const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );

// What the panel says of pool card `index`. `lookup(id)`: the card; `info`: content.artifactInfo.
export function deskCards({ run, lookup, image, info }) {
  const at = (index) =>
    modifiedCard(lookup(run().pool[index]), run(), index) || {};
  return {
    isExtra: (index) => isExtraDeckCard(lookup(run().pool[index])),
    picture: (index) => image(run().pool[index]),
    title: (index) => at(index).name || "",
    brief: (index) => {
      const card = at(index);
      if (!(card.data?.type & 1)) return card.data ? cardTypeLabel(card) : "";
      const [atk, def] = deckStats(card, run(), index, info);
      return `ATK ${card.atk < 0 ? "?" : atk} / DEF ${card.defense < 0 ? "?" : def}`;
    },
    facts: (index) => {
      const card = at(index);
      return card.data
        ? `${cardFacts(card)}<p class="mouse-details-effect">${esc(displayCardText(card.desc))}</p>${addedArchetypeLines(card)}`
        : "";
    },
  };
}

// The pool index a move of card `index` toggles: a copy still in the deck to take out, or one still outside to add.
export function deskCopy(run, index, op) {
  const chosen = new Set(run.selected),
    right = (i) => chosen.has(i) === (op === "remove");
  if (right(index) || run.card_mods?.[index] !== undefined) return index;
  return run.pool.findIndex(
    (id, i) =>
      id === run.pool[index] &&
      right(i) &&
      isPartnerCopy(run, i) === isPartnerCopy(run, index) &&
      run.card_mods?.[i] === undefined,
  );
}

// One column opens on the Deck, as solo, until the player asks for another view. Call it before deckOrder.
export function openDeskPane(ed) {
  if (
    !ed.deckSplit &&
    ed.deckStatus === DEFAULT_DECK_STATUS &&
    !ed.deckStatusPicked
  )
    ed.deckStatus = "In";
}

// ed: the UI that holds the editor's state (deckStatus, deckSort, deckSplit). desk: { key, run, locked, lookup, image,
// info, inspect(id, index), toggle(index), render(), heading, labels, sections, setSection }.
export function mountSharedDesk(root, ed, desk) {
  const page = root.querySelector(".draft-scroll")?.closest(".page"),
    body = page?.querySelector(".draft-scroll");
  if (!body) return;
  const run = () => desk.run;
  // Notes and warnings of the page go over its cards.
  const notes = [
    ...page.querySelectorAll(
      ":scope>.tag-status,.draft-scroll>p[role=status],.draft-inspect-help,.draft-editor-relics,.collector-deck-footer",
    ),
  ].filter((note) => note.textContent.trim() || note.children.length);
  const summary = body.querySelector(".draft-summary");
  ed.desk = {
    ...desk,
    ...deskCards({ ...desk, run }),
    run,
    pane: ed.deckStatus,
    showsStats: ed.deckSort === "ATK" || ed.deckSort === "DEF",
    fresh:
      (desk.run.new_cards_from ?? desk.run.pool.length) < desk.run.pool.length,
    setPane: (status) => {
      ed.deckStatus = status;
      ed.deckStatusPicked = true;
      rememberDeckSort({ status });
      desk.render();
    },
    move: (index, op) => {
      const copy = deskCopy(desk.run, index, op);
      if (copy >= 0) desk.toggle(copy);
    },
    inspect: (index) => desk.inspect(desk.run.pool[index], index),
  };
  page.classList.add("shared-desk");
  mountDeckDesk(page, ed.desk);
  const box = document.createElement("div");
  box.className = "deck-notes";
  box.append(...notes);
  page.querySelector(".draft-count").after(box);
  const traits = page.querySelector(".draft-count .deck-traits-line");
  if (traits) page.querySelector(".desk-more").append(traits);
  summary?.remove();
  // Which hand pressed: a click does not say so in every browser.
  page.addEventListener(
    "pointerdown",
    (event) => (ed.deskTouch = event.pointerType === "touch"),
    true,
  );
}

// A finger on the one-grid editor first shows the card in the panel, and a second tap moves it, as solo (mobile.js
// tapDraft). True when the tap only showed the card; the caller then leaves the deck alone.
export function tapOnlyShows(root, ed, tile) {
  const page = root.querySelector(".shared-desk");
  if (!page || !ed.desk || !tile?.matches?.(".cardbtn")) return false;
  const fresh = showDeskCard(page, ed.desk, tile);
  return fresh && !!ed.deskTouch && !ed.deckSplit;
}
