// Raider mode's screens (rules: game/run/raider_mode.py): its row in the New run window, the defeats left, what each
// opponent's deck holds, and the steal after a win: the wheel picks the rarity, then the player takes one of the cards.
// Imported by mobile.js; the run screens ask isRaid() where a Raider run differs. Python has already decided the wheel
// and the cards, so leaving and coming back changes nothing. Styles: styles/mobile/_78-raider-mode.scss.

export const isRaid = (run) => !!run?.raid;
/** The run's open steal, or null. */
export const openSteal = (run) => run?.raid?.steal || null;
export const RAID_LOSSES = 3; // raider_mode.MAX_LOSSES
export const RAID_DECK_MINIMUM = 40; // raider_mode.DECK_MINIMUM

// In the order of raider_mode.RARITIES.
const RARITIES = ["Common", "Rare", "Super", "Ultra"];
const CLASSES = ["common", "rare", "super", "ultra"];
const WHEEL_TURNS = 5;
const WHEEL_MS = 3600;
const REDUCED_WHEEL_MS = 200;
// The pointer never stops closer than this share of a slice to its edges, so the result is always clear.
const EDGE_SHARE = 0.2;

/** Copycat and the Dueling Engine cannot edit their decks, so Raider mode leaves them out (raider_mode.can_play). */
export const canPlayRaid = (duelist) =>
  !!duelist && !duelist.copycat && !duelist.engine_deck;

/** The Raider row of the New run window. */
export const raidRowMarkup = (duelist) =>
  canPlayRaid(duelist)
    ? '<div class="difficulty-easy-row"><button class="difficulty-easy difficulty-raid" data-do="difficulty-raid">Raider mode</button><small class="difficulty-warn">Steal a card after every win</small></div>'
    : "";

/** The rules shown before a Raider run starts. */
export const raidRulesMarkup = (btn) =>
  `<ul class="raid-rules"><li>You start with a full deck. No shop, packs, coins or relics.</li><li>After every win a wheel decides a rarity, and you steal one of three cards from the beaten deck.</li><li>Beat a boss, or win with at least 6,000 LP, for a better wheel.</li><li>Every duel starts at 8,000 LP. The third defeat ends the run.</li></ul><p class="difficulty-confirm muted">Unlocks and achievements are disabled in this mode.</p><div class="difficulty-confirm-actions">${btn("Back", "new")}${btn("Continue", "difficulty", 'data-raid="1"', "primary")}</div>`;

/** The defeats so far, as three marks. */
export function raidLossesMarkup(run) {
  const losses = run.raid.losses,
    marks = Array.from(
      { length: RAID_LOSSES },
      (_, i) => `<i${i < losses ? ' class="lost"' : ""}></i>`,
    ).join("");
  return `<span class="raid-losses" role="img" aria-label="Defeats: ${losses} / ${RAID_LOSSES}" title="Defeats: ${losses} / ${RAID_LOSSES}">${marks}</span>`;
}

/** How many cards of each rarity an opponent's deck holds. */
export function raidLootMarkup(run, opponent) {
  const loot = run.raid?.loot?.[opponent];
  if (!loot) return "";
  return `<div class="raid-loot">${loot.map((count, i) => `<span class="raid-${CLASSES[i]}"><b>${count}</b> <small>${RARITIES[i]}</small></span>`).join("")}</div>`;
}

const point = (degrees, radius) => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return `${(100 + radius * Math.cos(angle)).toFixed(2)} ${(100 + radius * Math.sin(angle)).toFixed(2)}`;
};
// The slices as [start, end] in degrees, clockwise from the top.
export function wheelSlices(weights) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let at = 0;
  return weights.map((weight) => [at, (at += (weight / total) * 360)]);
}
function wheelMarkup(weights) {
  const slices = wheelSlices(weights).map(
    ([from, to], i) =>
      `<path class="raid-${CLASSES[i]}" d="M100 100L${point(from, 96)}A96 96 0 ${to - from > 180 ? 1 : 0} 1 ${point(to, 96)}Z"/>`,
  );
  return `<div class="raid-wheel"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="rim" cx="100" cy="100" r="100"/><g class="raid-disc">${slices.join("")}</g><circle class="rim" cx="100" cy="100" r="26"/><path class="hub" d="M100 84 116 100 100 116 84 100Z"/></svg><svg class="raid-pointer" viewBox="0 0 24 20" aria-hidden="true"><path d="M0 0H24L12 20Z"/></svg></div>`;
}

/** The body of the steal screen. */
export function raidStealMarkup(run, { content, esc }) {
  const offer = openSteal(run),
    rival = content.characters[offer.opponent];
  return `<div class="raid-steal" data-step="wheel"><section class="raid-spin"><div class="raid-rival"><img src="assets/${esc(rival?.sprite)}" alt=""><div><h3>${esc(rival?.name)}</h3>${offer.brilliant ? '<p class="raid-brilliant">Brilliant win: better odds</p>' : "<p>Defeated</p>"}</div></div>${wheelMarkup(offer.weights)}<ul class="raid-odds">${offer.weights.map((weight, i) => `<li class="raid-${CLASSES[i]}"><span>${RARITIES[i]}</span><b>${weight}%</b></li>`).join("")}</ul></section><section class="raid-pick"><p class="raid-status" role="status">Spin the wheel to find out what you can steal.</p><div class="raid-cards">${offer.choices.map(() => '<span class="raid-card"><img src="assets/card-back.jpg" alt=""></span>').join("")}</div><div class="raid-detail"></div></section><footer><button class="primary" data-raid-spin>Spin the wheel</button><button class="primary" data-raid-take hidden disabled>Steal</button></footer></div>`;
}

/** Makes the steal screen work. take(index) sends the pick; details(card) is the markup under the cards. */
export function mountRaidSteal(
  root,
  offer,
  { card, image, esc, details, take, sound = () => {}, reduced = false },
) {
  const spin = root.querySelector("[data-raid-spin]"),
    takeButton = root.querySelector("[data-raid-take]"),
    status = root.querySelector(".raid-status"),
    detail = root.querySelector(".raid-detail"),
    cards = root.querySelector(".raid-cards");
  let picked = -1;

  function showCards() {
    if (!root.isConnected) return;
    root.dataset.step = "cards";
    root.dataset.rarity = CLASSES[offer.rarity];
    // Each part is an element of its own, so it is translated by itself.
    status.innerHTML =
      offer.rarity === offer.rolled
        ? `<b class="raid-${CLASSES[offer.rarity]}">${RARITIES[offer.rarity]}</b> <span>Choose a card to steal.</span>`
        : `<span>This deck has none left of that rarity.</span> <b class="raid-${CLASSES[offer.rarity]}">${RARITIES[offer.rarity]}</b> <span>Choose a card to steal.</span>`;
    cards.innerHTML = offer.choices
      .map(
        (id, i) =>
          `<button class="raid-card" data-raid-card="${i}" aria-pressed="false" aria-label="${esc(card(id)?.name)}"><img src="${image(id)}" alt=""><small class="raid-${CLASSES[offer.rarities[i]]}">${RARITIES[offer.rarities[i]]}</small></button>`,
      )
      .join("");
    spin.hidden = true;
    takeButton.hidden = false;
    sound("land");
  }

  async function turn() {
    spin.disabled = true;
    const [from, to] = wheelSlices(offer.weights)[offer.rolled],
      share = EDGE_SHARE + Math.random() * (1 - 2 * EDGE_SHARE),
      stop = 360 * WHEEL_TURNS - (from + (to - from) * share),
      disc = root.querySelector(".raid-disc"),
      duration = reduced ? REDUCED_WHEEL_MS : WHEEL_MS;
    disc.style.transform = `rotate(${stop}deg)`;
    sound("spin");
    disc.animate(
      [{ transform: "rotate(0deg)" }, { transform: `rotate(${stop}deg)` }],
      { duration, easing: "cubic-bezier(.12,.7,.15,1)" },
    );
    // A timer, not the animation's end: a hidden tab may never finish an animation.
    await new Promise((resolve) => setTimeout(resolve, duration + 350));
    showCards();
  }

  function pick(index) {
    picked = index;
    cards
      .querySelectorAll("[data-raid-card]")
      .forEach((button, i) =>
        button.setAttribute("aria-pressed", String(i === index)),
      );
    detail.innerHTML = details(card(offer.choices[index]));
    detail.scrollTop = 0;
    takeButton.disabled = false;
  }

  root.addEventListener("click", async (event) => {
    if (event.target.closest("[data-raid-spin]")) return void turn();
    const button = event.target.closest("[data-raid-card]");
    if (button) return pick(Number(button.dataset.raidCard));
    if (!event.target.closest("[data-raid-take]") || picked < 0) return;
    takeButton.disabled = true;
    try {
      await take(picked);
    } catch (error) {
      takeButton.disabled = false;
      throw error;
    }
  });
}
