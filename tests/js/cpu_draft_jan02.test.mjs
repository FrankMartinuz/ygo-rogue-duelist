// CPU Draft's rules (src/modes/cpu-draft.js): what the offers hold, the deck they build, and how the five duels go.
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DRAFT_RULES,
  draftDeck,
  draftDuelSetup,
  draftPhase,
  draftRecord,
  extraDeckFor,
  loadDraft,
  newDraft,
  offerPairs,
  recordDraftDuel,
  recordFinishedDraft,
  saveDraft,
  takePair,
  takeRelic,
} from "../../android/web/src/modes/cpu-draft.js";

const MONSTER = 1,
  SPELL = 2,
  FUSION = 64;
const card = (id, type, extra = {}) => ({
  id,
  name: `Card ${id}`,
  desc: "",
  level: 4,
  data: { type },
  ...extra,
});
// Eight duelists, each with decks of every tier made of its own ten monsters and ten Spells.
const cards = [],
  cpuDecks = {},
  characters = [];
for (let duelist = 0; duelist < 8; duelist++) {
  const ids = Array.from({ length: 20 }, (_, i) => duelist * 100 + i + 1);
  cards.push(...ids.map((id, i) => card(id, i < 10 ? MONSTER : SPELL)));
  characters.push({ name: `Duelist ${duelist}`, sprite: "x.png" });
  cpuDecks[duelist] = [1, 2, 3].map((tier) => ({
    label: `Tier ${tier}`,
    main: ids,
    extra: [],
  }));
}
const artifacts = Object.fromEntries(
    ["a", "b", "c", "d", "e", "f", "cursed_x"].map((key) => [
      key,
      [key, 50, ""],
    ]),
  ),
  content = {
    cards,
    characters,
    cpuDecks,
    artifacts,
    sandboxRelics: Object.keys(artifacts),
    fusionMaterials: { f: {} },
  };
const typeOf = (id) => cards.find((c) => c.id === id).data.type;
const drafted = () => {
  const draft = newDraft(content);
  while (draft.offer) takePair(draft, 0, content);
  return draft;
};

beforeEach(() => {
  const store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  });
});

describe("the picks", () => {
  it("build a 40-card deck with 23 monsters and no fourth copy", () => {
    const { main } = draftDeck(drafted(), content);
    expect(main).toHaveLength(40);
    expect(main.filter((id) => typeOf(id) === MONSTER)).toHaveLength(23);
    for (const id of main)
      expect(main.filter((x) => x === id).length).toBeLessThanOrEqual(
        DRAFT_RULES.copies,
      );
  });
  it("offer three pairs of different duelists", () => {
    const offer = offerPairs(content, [], "mixed", Math.random);
    expect(new Set(offer.map((pair) => pair.from)).size).toBe(3);
  });
  it("leave out a card whose named partner is missing", () => {
    const needy = card(9001, SPELL, { desc: 'Destroy it with "Absent One".' }),
      own = structuredClone(content);
    own.cards.push(needy);
    for (const decks of Object.values(own.cpuDecks))
      for (const deck of decks) deck.main.push(needy.id);
    for (let i = 0; i < 60; i++)
      expect(
        offerPairs(own, [], "support", Math.random).flatMap((p) => p.cards),
      ).not.toContain(needy.id);
  });
});

it("adds a Fusion Monster only with every named material, copies included", () => {
  const twin = card(9100, FUSION, { desc: '"Card 1" + "Card 1"\nText' });
  expect(extraDeckFor([cards[0]], [twin])).toEqual([]);
  expect(extraDeckFor([cards[0], cards[0]], [twin])).toEqual([9100]);
});

it("adds a Synchro Monster a Tuner and other monsters can make", () => {
  const TUNER = 0x1000,
    monster = (id, level, race, tuner = 0) =>
      card(id, MONSTER | tuner, { level, race, attribute: "EARTH" }),
    synchro = (id, level, desc) =>
      card(id, MONSTER | 0x2000, { level, desc: `${desc}\nText` }),
    main = [
      monster(1, 2, "Warrior", TUNER),
      monster(2, 3, "Plant"),
      monster(3, 2, "Warrior"),
    ],
    made = (extra) => extraDeckFor(main, [extra]).length === 1;
  expect(made(synchro(9200, 5, "1 Tuner + 1+ non-Tuner monsters"))).toBe(true);
  expect(made(synchro(9200, 7, "1 Tuner + 1+ non-Tuner monsters"))).toBe(true);
  expect(made(synchro(9200, 8, "1 Tuner + 1+ non-Tuner monsters"))).toBe(false);
  const plants = "1 Tuner + 1 or more non-Tuner Plant-Type monsters";
  expect(made(synchro(9200, 5, plants))).toBe(true);
  expect(made(synchro(9200, 7, plants))).toBe(false);
  expect(made(synchro(9200, 5, "1 DARK Tuner + 1+ non-Tuner monsters"))).toBe(
    false,
  );
  expect(
    made(synchro(9200, 5, '"Card 1" + 1 or more non-Tuner monsters')),
  ).toBe(true);
  expect(
    made(synchro(9200, 5, '"Card 7" + 1 or more non-Tuner monsters')),
  ).toBe(false);
});

describe("the duels", () => {
  it("go up in tier against five different duelists", () => {
    const { opponents } = newDraft(content);
    expect(opponents.map(({ deck }) => deck + 1)).toEqual(DRAFT_RULES.duels);
    expect(new Set(opponents.map(({ id }) => id)).size).toBe(5);
  });
  it("give a relic after a win, never a shadow or fused one, and none after the last", () => {
    const draft = drafted();
    for (let duel = 1; duel <= 5; duel++) {
      expect(draftPhase(draft)).toBe("duel");
      recordDraftDuel(draft, 0, content);
      if (duel === 5) break;
      expect(draft.relicOffer).not.toContain("cursed_x");
      expect(draft.relicOffer).not.toContain("f");
      takeRelic(draft, 0);
    }
    expect(draftPhase(draft)).toBe("over");
    expect(new Set(draft.relics).size).toBe(4);
  });
  it("play a lost or drawn duel again and end at the second defeat", () => {
    const draft = drafted(),
      rival = draftDuelSetup(draft, content, 0).characters[1];
    recordDraftDuel(draft, 2, content);
    recordDraftDuel(draft, 1, content);
    expect(draftPhase(draft)).toBe("duel");
    expect(draftDuelSetup(draft, content, 0).characters[1]).toBe(rival);
    recordDraftDuel(draft, 1, content);
    expect(draftPhase(draft)).toBe("over");
  });
});

it("keeps the draft and the record on the device, and drops a draft whose cards are gone", () => {
  const draft = drafted();
  saveDraft(draft);
  expect(loadDraft(content)).toEqual(draft);
  expect(loadDraft({ ...content, cards: cards.slice(0, 5) })).toBeNull();
  recordFinishedDraft({ ...draft, wins: 3 });
  recordFinishedDraft({ ...draft, wins: 5 });
  expect(draftRecord()).toEqual({ played: 2, best: 5, perfect: 1 });
});
