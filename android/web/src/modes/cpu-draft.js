// CPU Draft: twenty picks of a pair of cards out of three build a 40-card deck, then five duels against the CPU. This is
// the rules half (no screen, no engine): cpu-draft-view.js draws it and mobile.js plays its duels as Free Duels
// (startSandbox). The draft lives on this device only, in its own localStorage entry; no run, coin or statistic is touched.
import { isExtraDeckCard } from "../engine/extra-deck.js";

/** The rules, all in one place. */
export const DRAFT_RULES = {
  // Pairs on offer at each pick.
  options: 3,
  // What the pairs of the draft hold, and how many picks of each kind: 20 picks, 40 cards, 23 of them monsters.
  picks: { monsters: 6, mixed: 11, support: 3 },
  // The campaign tier of each duel's opponent deck, in order.
  duels: [1, 2, 2, 3, 3],
  // The draft ends at this many defeats; before that, a lost duel is played again.
  defeats: 2,
  // Relics on offer after a won duel (the last one ends the draft).
  relics: 3,
  // Copies of one card name a deck may hold.
  copies: 3,
};
// The campaign tiers whose decks the offered pairs come from.
const SOURCE_TIERS = [2, 3];
const EXTRA_DECK_LIMIT = 15;
// Tries at drawing a pair from one deck after another before the looser rules apply.
const PAIR_ATTEMPTS = 400;
// A monster up to this Level needs no Tribute.
const NO_TRIBUTE_LEVEL = 4;
// In a mixed pair, how often a monster that needs a Tribute is let through.
const TRIBUTE_CHANCE = 0.45;
// localStorage keys: the draft being played and the record.
const DRAFT_KEY = "ygo-cpu-draft-v1",
  RECORD_KEY = "ygo-cpu-draft-record-v1";
// EDOPro card type bits.
const TYPE = {
  monster: 1,
  spell: 2,
  normal: 16,
  ritual: 128,
  tuner: 0x1000,
  synchro: 0x2000,
};

const ATTRIBUTES = [
  "EARTH",
  "WATER",
  "FIRE",
  "WIND",
  "LIGHT",
  "DARK",
  "DIVINE",
];

const pick = (list, random) => list[Math.floor(random() * list.length)];
const shuffled = (list, random) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const isMonster = (card) => !!(card.data.type & TYPE.monster);
const isTributeMonster = (card) =>
  isMonster(card) &&
  !(card.data.type & TYPE.ritual) &&
  (card.level || 0) > NO_TRIBUTE_LEVEL;

// ---- What a card needs ----
// Names in quotes that are no card to own: Tokens and the words for a way of Summoning.
const NOT_A_CARD = /Token|^(Fusion|Ritual|Polymerization)$/;
// The names a card's text leans on, in quotes. "Always treated as" notes and its own name do not count, nor does the
// flavour text of a Normal Monster.
function namedCards(card) {
  if (card.data.type & TYPE.normal) return [];
  const text = card.desc.replace(/\([^)]*always treated as[^)]*\)/gi, "");
  return [...text.matchAll(/"([^"]+)"/g)]
    .map((match) => match[1])
    .filter((name) => name !== card.name && !NOT_A_CARD.test(name));
}
// A Spell or Trap that only works with an Extra Deck (Polymerization, Metamorphosis...).
const needsExtraDeck = (card) =>
  !isMonster(card) && /Fusion (Summon|Monster)|Extra Deck/.test(card.desc);
// The five pieces that win together never come as pairs.
const isPiece = (card) => /Exodia|Forbidden One/.test(card.name);

// The materials of a Fusion Monster that names them all ("A" + "B"), or null.
function fusionMaterials(card) {
  const line = card.desc.split("\n")[0].trim();
  return /^"[^"]+"(\s*\+\s*"[^"]+")+$/.test(line)
    ? [...line.matchAll(/"([^"]+)"/g)].map((match) => match[1])
    : null;
}
// Whether a material of a Synchro Monster ('1 EARTH Tuner', '"Junk Synchron"', '1+ non-Tuner Zombie monsters') can be
// this card.
function isMaterial(text, card) {
  const name = text.match(/"([^"]+)"/)?.[1];
  if (name) return card.name === name;
  const word = (value) => new RegExp(`\\b${value}\\b`).test(text),
    attribute = ATTRIBUTES.find(word);
  if (attribute && card.attribute !== attribute) return false;
  const race = text.match(/non-Tuner (.+?)(?:-Type)? monsters?$/)?.[1];
  return !race || race === attribute || card.race === race;
}
// True when a Tuner and other monsters of the Main Deck add up to this Synchro Monster's Level, as its first line asks.
function canSynchro(card, main) {
  const line = card.desc.split("\n")[0].trim(),
    [tunerText, othersText] = line.split(/\s\+\s/);
  if (!othersText || !/non-Tuner/.test(othersText)) return false;
  const level = (monster) => monster.level || 0,
    isTuner = (monster) => !!(monster.data.type & TYPE.tuner);
  const sums = new Set([0]);
  for (const monster of main)
    if (
      isMonster(monster) &&
      !isTuner(monster) &&
      level(monster) &&
      isMaterial(othersText, monster)
    )
      for (const sum of [...sums])
        if (sum + level(monster) < level(card)) sums.add(sum + level(monster));
  return main.some(
    (tuner) =>
      isTuner(tuner) &&
      isMaterial(tunerText, tuner) &&
      level(tuner) < level(card) &&
      sums.has(level(card) - level(tuner)),
  );
}
/**
 * The Extra Deck a Main Deck comes with: every Fusion Monster whose named materials are all in it, and every Synchro
 * Monster a Tuner and other monsters in it can make.
 */
export function extraDeckFor(main, cards) {
  const names = new Map();
  for (const card of main)
    names.set(card.name, (names.get(card.name) || 0) + 1);
  const taken = new Set(),
    extra = [];
  for (const card of cards) {
    if (!isExtraDeckCard(card) || taken.has(card.name)) continue;
    const materials = fusionMaterials(card);
    if (
      !(card.data.type & TYPE.synchro && canSynchro(card, main)) &&
      !materials?.every(
        (name) =>
          (names.get(name) || 0) >=
          materials.filter((other) => other === name).length,
      )
    )
      continue;
    taken.add(card.name);
    extra.push(card);
  }
  return extra
    .sort((a, b) => (b.atk || 0) - (a.atk || 0))
    .slice(0, EXTRA_DECK_LIMIT)
    .map((card) => card.id);
}

// ---- Offers ----
// Campaign tier n's deck in a CPU deck's label ("Tier 2", "Tier 2 / Tier 3").
const ofTier = (deck, tier) => deck.label.split(" / ").includes(`Tier ${tier}`);
/** Every [character id, deck index] whose deck belongs to one of the tiers. */
function decksOfTiers(content, tiers) {
  return Object.entries(content.cpuDecks).flatMap(([id, decks]) =>
    content.characters[id] && Number(id) >= 0
      ? decks.flatMap((deck, index) =>
          deck.main.length && tiers.some((tier) => ofTier(deck, tier))
            ? [[Number(id), index]]
            : [],
        )
      : [],
  );
}
const cardMap = (content) => new Map(content.cards.map((c) => [c.id, c]));

// True when this pair can join the cards already picked: copies, and something for each card's text to work with.
function fits(pair, owned, cards, rules) {
  const all = [...owned, ...pair];
  if (
    pair.some(
      (card) => all.filter((x) => x.name === card.name).length > rules.copies,
    )
  )
    return false;
  const extraNames = () => {
    const extra = new Set(extraDeckFor(all, cards));
    return cards.filter((card) => extra.has(card.id)).map((card) => card.name);
  };
  const names = (self) => all.filter((x) => x !== self).map((x) => x.name);
  for (const card of pair) {
    const wanted = namedCards(card),
      others = names(card);
    if (
      wanted.length &&
      !wanted.some((name) => others.some((other) => other.includes(name))) &&
      // A Tuner may name the Synchro Monster it is for, which the Extra Deck then holds.
      !(
        card.data.type & TYPE.tuner &&
        extraNames().some((other) =>
          wanted.some((name) => other.includes(name)),
        )
      )
    )
      return false;
    if (
      card.data.type & TYPE.ritual &&
      !all.some(
        (other) =>
          other !== card &&
          other.data.type & TYPE.ritual &&
          isMonster(other) !== isMonster(card) &&
          (other.desc.includes(`"${card.name}"`) ||
            card.desc.includes(`"${other.name}"`)),
      )
    )
      return false;
  }
  return !pair.some(needsExtraDeck) || extraDeckFor(all, cards).length > 0;
}
// Two different cards of one deck, of the kinds this pick holds.
function drawPair(deck, kind, random) {
  const monsters = deck.filter(isMonster),
    support = deck.filter((card) => !isMonster(card));
  const first = pick(kind === "support" ? support : monsters, random);
  if (!first) return null;
  const rest = (kind === "monsters" ? monsters : support).filter(
    (card) => card.name !== first.name,
  );
  const second = pick(rest, random);
  if (!second) return null;
  if (
    kind === "monsters" &&
    isTributeMonster(first) &&
    isTributeMonster(second)
  )
    return null;
  if (kind === "mixed" && isTributeMonster(first) && random() > TRIBUTE_CHANCE)
    return null;
  return [first, second];
}
/**
 * The pairs of one pick: [{cards: [id, id], from: character id}]. The two cards of a pair come from the same campaign
 * deck, so they belong together; the pairs of an offer come from different duelists and share no card.
 */
export function offerPairs(content, owned, kind, random, rules = DRAFT_RULES) {
  const byId = cardMap(content),
    sources = decksOfTiers(content, SOURCE_TIERS),
    picked = owned.map((id) => byId.get(id)).filter(Boolean),
    offer = [],
    names = new Set();
  for (
    let attempt = 0;
    offer.length < rules.options && attempt < PAIR_ATTEMPTS;
    attempt++
  ) {
    const [from, index] = pick(sources, random);
    if (offer.some((pair) => pair.from === from)) continue;
    const deck = content.cpuDecks[from][index].main
      .map((id) => byId.get(id))
      .filter((card) => card && !isExtraDeckCard(card) && !isPiece(card));
    const pair = drawPair(deck, kind, random);
    if (!pair || pair.some((card) => names.has(card.name))) continue;
    if (!fits(pair, picked, content.cards, rules)) continue;
    pair.forEach((card) => names.add(card.name));
    offer.push({ cards: pair.map((card) => card.id), from });
  }
  if (offer.length < rules.options)
    throw Error("Not enough cards for a draft.");
  return offer;
}
// Relics of one offer: none owned, no shadow or fused relic, cheap ones more often (the shops' prices follow strength).
function offerRelics(content, owned, random, rules) {
  const left = (content.sandboxRelics || []).filter(
      (key) =>
        content.artifacts[key] &&
        !owned.includes(key) &&
        !key.startsWith("cursed_") &&
        !content.fusionMaterials?.[key],
    ),
    weight = (key) => 1 / Math.max(1, Number(content.artifacts[key][1]) || 1),
    offer = [];
  while (offer.length < rules.relics && left.length) {
    let roll = random() * left.reduce((sum, key) => sum + weight(key), 0);
    const at = left.findIndex((key) => (roll -= weight(key)) < 0);
    offer.push(...left.splice(at < 0 ? left.length - 1 : at, 1));
  }
  return offer;
}
// One opponent per duel, none twice, each with a deck of that duel's tier.
function drawOpponents(content, random, rules) {
  const met = new Set();
  return rules.duels.map((tier) => {
    const [id, deck] = pick(
      decksOfTiers(content, [tier]).filter(([id]) => !met.has(id)),
      random,
    );
    met.add(id);
    return { id, deck };
  });
}

// ---- The draft ----
/** A new draft, its first offer included. */
export function newDraft(content, random = Math.random, rules = DRAFT_RULES) {
  const kinds = shuffled(
      Object.entries(rules.picks).flatMap(([kind, count]) =>
        Array(count).fill(kind),
      ),
      random,
    ),
    draft = {
      kinds,
      cards: [],
      offer: null,
      relics: [],
      relicOffer: null,
      opponents: drawOpponents(content, random, rules),
      wins: 0,
      defeats: 0,
    };
  draft.offer = offerPairs(content, [], kinds[0], random, rules);
  return draft;
}
/** "pick", "relic", "duel" or "over". */
export function draftPhase(draft, rules = DRAFT_RULES) {
  if (draft.offer) return "pick";
  if (draft.wins >= draft.opponents.length || draft.defeats >= rules.defeats)
    return "over";
  return draft.relicOffer ? "relic" : "duel";
}
/** Number of the pick on offer, from 1. */
export const pickNumber = (draft) => draft.cards.length / 2 + 1;
/** Takes pair `index` and deals the next offer, or ends the picks. */
export function takePair(
  draft,
  index,
  content,
  random = Math.random,
  rules = DRAFT_RULES,
) {
  const pair = draft.offer?.[index];
  if (!pair) return;
  const cards = [...draft.cards, ...pair.cards],
    kind = draft.kinds[cards.length / 2];
  draft.offer = kind ? offerPairs(content, cards, kind, random, rules) : null;
  draft.cards = cards;
}
export function takeRelic(draft, index) {
  const relic = draft.relicOffer?.[index];
  if (!relic) return;
  draft.relics.push(relic);
  draft.relicOffer = null;
}
/** Enters a duel's result: winner 0 the player, 1 the CPU, 2 a draw (played again). */
export function recordDraftDuel(
  draft,
  winner,
  content,
  random = Math.random,
  rules = DRAFT_RULES,
) {
  if (draftPhase(draft, rules) !== "duel") return;
  if (winner === 1) draft.defeats++;
  if (winner !== 0) return;
  draft.wins++;
  if (draft.wins < draft.opponents.length) {
    const offer = offerRelics(content, draft.relics, random, rules);
    draft.relicOffer = offer.length ? offer : null;
  }
}
/** The player's deck, as the duel takes it. */
export function draftDeck(draft, content) {
  const byId = cardMap(content);
  return {
    main: [...draft.cards],
    extra: extraDeckFor(
      draft.cards.map((id) => byId.get(id)),
      content.cards,
    ),
  };
}
/** The Free Duel (mobile.js startSandbox) of the next duel, for the player's character. */
export function draftDuelSetup(draft, content, character) {
  const { id, deck } = draft.opponents[draft.wins],
    cpu = content.cpuDecks[id][deck];
  return {
    characters: [character, id],
    decks: [
      draftDeck(draft, content),
      { main: [...cpu.main], extra: [...(cpu.extra || [])] },
    ],
    relics: [[...draft.relics], []],
    cpuDraft: true,
  };
}

// ---- Saved on this device ----
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {}
};
// A draft from a build (or a mod) whose cards, relics or opponents are gone cannot go on.
function playable(draft, content) {
  const ids = new Set(content.cards.map((card) => card.id));
  return (
    Array.isArray(draft?.cards) &&
    [
      ...draft.cards,
      ...(draft.offer || []).flatMap((pair) => pair.cards),
    ].every((id) => ids.has(id)) &&
    [...draft.relics, ...(draft.relicOffer || [])].every(
      (key) => content.artifacts[key],
    ) &&
    draft.opponents.every(
      ({ id, deck }) =>
        content.characters[id] && content.cpuDecks[id]?.[deck]?.main.length,
    )
  );
}
export function loadDraft(content) {
  const draft = read(DRAFT_KEY);
  try {
    return playable(draft, content) ? draft : null;
  } catch {
    return null;
  }
}
/** Saves the draft; null forgets it. */
export const saveDraft = (draft) => write(DRAFT_KEY, draft);
/** {played, best, perfect}: drafts finished, most duels won in one, drafts with every duel won. */
export const draftRecord = () => ({
  played: 0,
  best: 0,
  perfect: 0,
  ...read(RECORD_KEY),
});
/** Adds a finished draft to the record. */
export function recordFinishedDraft(draft) {
  const record = draftRecord();
  record.played++;
  record.best = Math.max(record.best, draft.wins);
  if (draft.wins >= draft.opponents.length) record.perfect++;
  write(RECORD_KEY, record);
}
