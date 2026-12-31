// The end of a run (mockups approved 2026-12-31): the duelist of a won run, or whoever won the last duel of a lost one,
// in front of the beams of the boss screen, then the run in figures and a bar with what comes next. mobile.js draws the
// parts as before and calls mountRunEnd, which puts them in place; the figures are those of the run card (runCardData),
// and the card itself stays folded below, ready to copy. Layout: styles/mobile/_63-run-end.scss.
import { BOSS_BEAMS, paintBossTone } from "./boss-scene.js";
import { MARK_ICON } from "./boss-marks.js";

const DECK_SHOWN = 60;

// The duel that ended a lost run: whoever won it, or null when its record is missing.
export const lastOpponent = (duels) =>
  duels.findLast((duel) => duel && !duel.missing && !duel.won) || null;

// data: runCardData(run); marks: boss marks this run earned, held: marks to spend now.
export function mountRunEnd(page, data, { marks = 0, held = 0, tr, esc }) {
  const layout = page?.querySelector(".run-end-layout");
  if (!layout) return;
  const take = (selector) => layout.querySelector(selector),
    beaten = data.won ? null : lastOpponent(data.duels),
    portrait = beaten?.sprite || data.portrait,
    name = beaten?.name || data.name,
    deck = data.deck || data.lostDeck,
    cards = deck ? [...deck.main, ...deck.extra].slice(0, DECK_SHOWN) : [],
    met = data.duels.filter((duel) => duel?.sprite);

  const hero = document.createElement("section");
  hero.className = "end-hero";
  hero.innerHTML = `<div class="end-stage">${BOSS_BEAMS}<img src="${esc(portrait)}" alt="">${data.won ? `<b class="end-name">${esc(name)}</b>` : ""}</div>${
    data.won
      ? ""
      : `<h1>${beaten ? tr("{0} defeated you").replace("{0}", esc(tr(name))) : esc(tr("Game over"))}</h1><p>${esc(data.eyebrow)}</p><p class="end-cause">${esc(data.outcome.lead)}${data.outcome.cardName ? ` <b>${esc(data.outcome.cardName)}</b>` : ""}</p>`
  }`;
  const facts = document.createElement("section");
  facts.className = "end-facts";
  facts.innerHTML = `${marks ? `<div class="end-marks"><i>${MARK_ICON}</i><span><b>Boss marks: ${held}</b><small>Every boss you beat gives you a mark, kept even when you lose the run.</small></span></div>` : ""}<dl class="end-figures">${data.stats.map(([label, value]) => `<div><dd>${esc(value)}</dd><dt>${esc(label)}</dt></div>`).join("")}</dl>${met.length ? `<h3>Duels</h3><div class="end-duels">${met.map((duel) => `<img src="${esc(duel.sprite)}" alt="${esc(duel.name)}" title="${esc(duel.name)}"${duel.won ? "" : ' class="lost"'} loading="lazy">`).join("")}</div>` : ""}${cards.length ? `<h3>Final deck</h3><div class="end-deck">${cards.map((src) => `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">`).join("")}</div>` : ""}`;
  // The card to share, folded: its picture is drawn either way, so Copy and Download work at once.
  const card = document.createElement("details");
  card.className = "end-card";
  card.innerHTML = "<summary>Run summary</summary>";
  card.append(take(".run-card"));

  const left = take(".run-end-left"),
    next = take(".run-end-next"),
    bar = document.createElement("footer");
  bar.className = "end-actions";
  left.prepend(hero);
  facts.append(take(".run-card-share"), card);
  const loop = next?.querySelector(".run-end-loop > p, .run-end-gallery");
  if (loop) facts.append(loop);
  if (next) bar.append(...next.querySelectorAll("button"));
  take(".run-end-right").replaceWith(facts);
  page.append(bar);
  page.classList.add("run-end-page");
  if (!data.won) page.classList.add("lost");
  paintBossTone(hero, portrait);
}
