// The event lane of the opponent screen (game/run/crossroads_events.py, 2026-12-31): its icon, cost, reward and button,
// what happened once it is accepted, and the window where the player picks the cards or the relic it asks for. mobile.js
// adds the lane after the opponents; route-lanes.js gives it a sign and a place on the road.
import {
  curseDescription,
  curseIconFile,
  safe as esc,
} from "../packs/experience-ui.js";
import { translateWith } from "../cards/card-links.js";
import { t } from "../core/i18n.js";

const icon = (name) => `assets/icons/pixel/action-${name}.png`;
// coins: what the event costs, checked again by the backend. ask: the picking window's sentence.
export const EVENTS = {
  peddler: {
    name: "The Peddler",
    icon: icon("exchange"),
    cost: "Name 5 cards of your Main Deck: 2 of them, drawn by lot, are gone",
    gain: "Choose 1 of 3 relics worth up to 90 coins",
    ask: "Choose 5 cards of your Main Deck. The Peddler takes 2 of them, drawn by lot.",
    confirm: "Hand over",
  },
  pact: {
    name: "The Pact",
    icon: icon("damage-lp"),
    cost: "A quarter of your current LP",
    gain: "1 more copy of a card in your Deck, up to 3 copies",
    ask: "Choose the card you get another copy of.",
    confirm: "Seal the pact",
  },
  wager: {
    name: "The Wager",
    icon: icon("dice"),
    cost: "40 coins",
    gain: "A coin toss: heads pays 90 coins, tails nothing",
    coins: 40,
  },
  contract: {
    name: "The Contract",
    icon: icon("skull"),
    cost: "This curse in your next duel",
    gain: "100 coins if you win that duel",
  },
  trade: {
    name: "The Trade",
    icon: icon("ring"),
    cost: "1 of your relics",
    gain: "Choose 1 of 3 relics of a similar price",
    ask: "Choose the relic to give up. Your starting relic, shadow relics and fused relics stay with you.",
    confirm: "Give up",
  },
  rest: {
    name: "The Rest",
    icon: icon("recover-lp"),
    cost: "50 coins",
    gain: "Recover 2,000 LP, up to your limit",
    coins: 50,
  },
};
// The lane's data-encounter, where the opponents have their id.
export const EVENT_LANE = "event";

// The event of the opponent screen the run is on, or null.
export function crossroadsEvent(run) {
  const event = run?.crossroads;
  return event &&
    EVENTS[event.kind] &&
    event.at === `${run.loop || 0}:${run.round}`
    ? event
    : null;
}

// What an accepted event did, in one sentence.
function outcome(content, event, cardName) {
  const { cards = [], lp, won, relic } = event.result,
    name = (id) => esc(t(cardName(id))),
    amount = Number(lp || 0).toLocaleString();
  switch (event.kind) {
    case "peddler":
      return translateWith("The Peddler took {0} and {1}.", ...cards.map(name));
    case "pact":
      return translateWith(
        "You paid {0} LP for a copy of {1}.",
        amount,
        name(cards[0]),
      );
    case "wager":
      return translateWith(
        won ? "Heads: you win {0} coins." : "Tails: you lose {0} coins.",
        won ? 90 : 40,
      );
    case "contract":
      return translateWith(
        "The curse is active in your next duel. Win it for {0} coins.",
        100,
      );
    case "trade":
      return translateWith(
        "You gave up {0}.",
        esc(t(content.artifacts[relic]?.[0] || "")),
      );
    default:
      return translateWith("You recovered {0} LP.", amount);
  }
}

const row = (kind, caption, body, picture) =>
  `<div class="reward event-row event-${kind}">${picture}<span><span class="boost-caption">${caption}</span>${body}</span></div>`;

// The lane itself; button is mobile.js btn, cardName(id) the name of a card.
export function eventLane(content, run, { button, cardName }) {
  const event = crossroadsEvent(run);
  if (!event) return "";
  const { name, icon: picture, cost, gain, coins = 0 } = EVENTS[event.kind],
    hero = `<div class="encounter-hero event-hero"><span class="event-icon"><img src="${picture}" alt=""></span><h2>${name}</h2></div>`,
    open = `<section class="opponent crossroads-event${event.result ? " event-over" : ""}" data-encounter="${EVENT_LANE}">${hero}`;
  const curse = event.curse,
    curseRow = curse
      ? row(
          "cost",
          EVENTS.contract.cost,
          `<b>${esc(content.curses[curse]?.[0])}</b><small>${esc(curseDescription(content, curse, run.challenge_level))}</small>`,
          `<img src="${curseIconFile(curse)}" alt="">`,
        )
      : "";
  if (event.result)
    return `${open}${curseRow}<div class="reward event-row event-outcome" role="status"><span><b data-no-i18n>${outcome(content, event, cardName)}</b><small>Now choose your opponent.</small></span></div></section>`;
  const poor = coins > run.gold;
  return `${open}${curseRow || row("cost", "You give", `<b>${cost}</b>`, "")}${row("gain", "You get", `<b>${gain}</b>`, "")}${button(poor ? "Not enough coins" : "Accept", "crossroads-accept", poor ? "disabled" : "", "primary")}</section>`;
}

// The picking window's body: options is the backend's answer, {cards | relics, count}.
export function eventPickMarkup(
  content,
  run,
  options,
  { button, cardButton, relicArtwork, relicImage },
) {
  const { ask, confirm } = EVENTS[run.crossroads.kind],
    choices = options.cards
      ? options.cards
          .map((index) =>
            cardButton(
              run.pool[index],
              `data-do="crossroads-pick" data-code="${run.pool[index]}" data-event-pick="${index}" aria-pressed="false"`,
            ),
          )
          .join("")
      : options.relics
          .map((key) => {
            const [name, price, text] = content.artifacts[key];
            return `<button type="button" class="event-relic" data-do="crossroads-pick" data-event-pick="${esc(key)}" aria-pressed="false">${relicArtwork(relicImage(content.artifactInfo[key].art))}<span class="event-relic-text"><b>${esc(name)}</b><span>${esc(text)}</span><small>Shop price ${price}</small></span></button>`;
          })
          .join("");
  return `<div class="window-body event-pick" data-count="${options.count}"><p>${ask}</p><div class="${options.cards ? "cardgrid relic-card-choices" : "event-relics"}">${choices}</div></div><div class="window-actions">${options.count > 1 ? `<output class="event-picked">0 / ${options.count}</output>` : ""}${button(confirm, "crossroads-confirm", "disabled", "primary")}</div>`;
}

// A tap on a choice: picks it or puts it back. With one to pick, a tap moves the pick; a full hand takes no more.
export function toggleEventPick(choice) {
  const page = choice.closest(".event-pick"),
    // The count and the button stand under the choices, in the window's own row.
    window = page.parentElement || page,
    count = Number(page.dataset.count),
    chosen = [...window.querySelectorAll('[aria-pressed="true"]')],
    on = choice.getAttribute("aria-pressed") !== "true";
  if (on && count === 1) for (const other of chosen) press(other, false);
  if (!on || count === 1 || chosen.length < count) press(choice, on);
  const picked = window.querySelectorAll('[aria-pressed="true"]').length,
    tally = window.querySelector(".event-picked");
  if (tally) tally.textContent = `${picked} / ${count}`;
  window.querySelector('[data-do="crossroads-confirm"]').disabled =
    picked !== count;
}
function press(choice, on) {
  choice.setAttribute("aria-pressed", String(on));
  choice.classList.toggle("selected", on);
}

// The picks to send: card pool places as numbers, relics by their key.
export const eventPicks = (window) =>
  [...window.querySelectorAll('[aria-pressed="true"]')].map(
    ({ dataset: { code, eventPick } }) =>
      code ? Number(eventPick) : eventPick,
  );
