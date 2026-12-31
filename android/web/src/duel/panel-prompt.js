// The questions of a duel that stand in the card panel instead of over the board (mockups 18, 19, 21 and 22 of 2026-12-31):
// the open chain, an attack with both monsters, and the row with the two answers. mobile.js promptMarkup draws them;
// looks: styles/mobile/_65-duel-answers.scss.
import { duelGlyph } from "./duel-panel.js";

/** The row for the answers to a choice on the board. Phones have it in place of Battle and End turn, PC under the card. */
export const answerRow = (buttons, hint = "") =>
  `<div class="answer-row" role="group" aria-label="Answer">${hint}<div class="answer-buttons">${buttons}</div></div>`;

/** links: { link, name, image, mine } from first to last; the last one, which resolves first, stands on top. */
export const chainListMarkup = (links) =>
  `<section class="panel-prompt chain-list" aria-label="Chain"><header><h3>Chain</h3><span>${links.length === 1 ? "1 link" : `${links.length} links`}</span></header><ol reversed>${links
    .toReversed()
    .map(
      ({ link, name, image, mine, code }) =>
        `<li class="${mine ? "own" : "enemy"}"><b>${link}</b><button type="button" data-inspect="${code}" aria-label="${name}"><img src="${image}" alt=""></button><span><strong>${name}</strong><small>${mine ? "You" : "Opponent"}</small></span></li>`,
    )
    .join("")}</ol></section>`;

/**
 * What the numbers alone say an attack does; card effects are not counted. target: { attack, defense, defending, hidden }.
 * Returns { kind: "win" | "lose" | "even" | "unknown", damage, to } with `to` the seat that loses LP (0 you, 1 opponent).
 */
export function battleForecast(attack, target) {
  if (target.hidden) return { kind: "unknown", damage: 0, to: null };
  const against = target.defending ? target.defense : target.attack,
    gap = attack - against;
  if (gap > 0)
    return target.defending
      ? { kind: "win", damage: 0, to: null }
      : { kind: "win", damage: gap, to: 1 };
  if (gap < 0) return { kind: "lose", damage: -gap, to: 0 };
  return { kind: "even", damage: 0, to: null };
}
const FORECASTS = {
  win: "Destroys the monster",
  lose: "Your monster loses",
  even: "No damage",
  unknown: "The card is face-down",
};

/** attacker and target: { name, image, value }; forecast from battleForecast. target is null until one is chosen. */
export function attackMarkup({ attacker, target, forecast }) {
  const side = (card, cls) =>
      `<figure class="${cls}">${card ? `<img src="${card.image}" alt="${card.name}"><figcaption>${card.value}</figcaption>` : ""}</figure>`,
    result = !target
      ? '<p class="attack-result">Choose the monster to attack</p>'
      : `<p class="attack-result ${forecast.kind}">${
          forecast.damage
            ? `<span>${forecast.to ? "Damage to the opponent" : "Damage to you"}</span> <b>${forecast.damage}</b>`
            : FORECASTS[forecast.kind]
        }</p>`;
  return `<section class="panel-prompt attack-panel" aria-label="Attack"><div class="attack-pair">${side(attacker, "own")}${duelGlyph("attack")}${side(target, "enemy")}</div>${result}</section>`;
}
