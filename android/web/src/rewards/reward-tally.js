// The coins won in a duel (mockup approved 2026-12-31): the sum and the records beside the lines it is made of.
// mobile.js showVictoryReceipt opens it and counts the sum up; closing it goes on to the cards, as Continue does.
// Layout: _62-run-screens.scss.
import { coinLabel } from "../shop/coin-label.js";

const TROPHY =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 14.660v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 21.978M14 14.660v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 21.978M18 9h1.500a1 1 0 0 0 0-5H18M4 22h16M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1zM6 9H4.500a1 1 0 0 1 0-5H6"/></svg>';

// total: coins of this duel; gold: coins of the run; bests: records beaten; notices and lines: ready markup.
export function tallyMarkup({ total, gold, bests, notices, lines }, { esc }) {
  return `<section class="window-body reward-tally"><div class="reward-tally-sum"><small>Coins earned</small><strong class="reward-tally-total">+${total.toLocaleString()} <img class="earned-coin" src="assets/ui/coins.png" alt="coins"></strong>${bests.map((text) => `<p class="reward-best">${TROPHY}<span>${esc(text)}</span></p>`).join("")}${notices}<p class="reward-tally-wallet"><span>Total</span><img src="assets/ui/coins.png" alt="coins"><b>${coinLabel(gold)}</b></p></div><div class="reward-tally-lines">${lines}</div></section><div class="window-actions"><button class="primary" data-do="reward-slots" autofocus>Continue</button></div>`;
}
