// The CPU's Synchro Summons: which Synchro Monster is worth its materials, which monster to Normal Summon so that one
// becomes possible, and which materials to send. Everything is read from Levels and card types, so new Synchro Monsters
// need no rules of their own; the rules engine still checks that each move is legal.
import {
  OcgLocation as L,
  OcgMessageType as M,
  OcgResponseType as R,
  SelectIdleCMDAction as I,
} from "../../vendor/package/dist/index.js";

const TYPE_TUNER = 0x1000;
const TYPE_SYNCHRO = 0x2000;
const FACE_UP = 5; // position bit 1 (face-up Attack) or 4 (face-up Defense)
const NO_TRIBUTE_LEVEL = 4;
const MAX_MATERIALS = 5;
// One strong body survives better than several weak ones with a little more ATK between them.
const SINGLE_BODY_WORTH = 1.35;
// What the effect text of a Synchro Monster adds to its ATK when two can be made.
const REMOVAL_WORTH = 300;
// Tuners whose own Summon brings back a monster from the GY: {card id: highest Level they revive}.
const REVIVING_TUNERS = { 63977008: 2 }; // Junk Synchron
// Monsters that Special Summon themselves from the GY while a Tuner is face-up.
const SELF_REVIVERS = new Set([23571046]); // Quillbolt Hedgehog

const typeOf = (duel, c) => duel.data[c.code]?.type || 0;
const levelOf = (duel, c) => c.level || duel.data[c.code]?.level || 0;
const attackOf = (duel, c) => c.attack ?? duel.data[c.code]?.attack ?? 0;
const isTuner = (duel, c) => !!(typeOf(duel, c) & TYPE_TUNER);
const isSynchro = (duel, c) => !!(typeOf(duel, c) & TYPE_SYNCHRO);

// Every set of 1 Tuner and 1 or more other monsters whose Levels add up to `level`.
export function materialSets(duel, monsters, level) {
  const sets = [];
  const others = monsters.filter((c) => !isTuner(duel, c));
  const grow = (from, picked, left) => {
    if (left === 0 && picked.length > 1) sets.push(picked);
    if (left <= 0 || picked.length >= MAX_MATERIALS) return;
    for (let i = from; i < others.length; i++)
      grow(i + 1, [...picked, others[i]], left - levelOf(duel, others[i]));
  };
  for (const tuner of monsters.filter((c) => isTuner(duel, c)))
    grow(0, [tuner], level - levelOf(duel, tuner));
  return sets;
}

const worth = (duel, c) =>
  attackOf(duel, c) +
  (/destroy|banish/i.test(duel.cards.get(c.code)?.desc || "")
    ? REMOVAL_WORTH
    : 0);

// The cheapest materials for this Synchro Monster, or null when it is not worth them.
function plan(duel, player, synchro, monsters) {
  const spent = (set) => set.reduce((sum, c) => sum + attackOf(duel, c), 0);
  const sets = materialSets(duel, monsters, levelOf(duel, synchro)).sort(
    (a, b) => spent(a) - spent(b),
  );
  const attack = attackOf(duel, synchro);
  const threat = Math.max(
    0,
    ...duel
      .query(1 - player, L.MZONE)
      .filter((c) => c && c.position & FACE_UP)
      .map((c) => c.attack || 0),
  );
  const standing = Math.max(0, ...monsters.map((c) => attackOf(duel, c)));
  return (
    sets.find(
      (set) =>
        set.every((c) => attackOf(duel, c) < attack) &&
        (spent(set) <= attack * SINGLE_BODY_WORTH ||
          (attack > threat && threat >= standing)),
    ) || null
  );
}

const faceUp = (duel, player) =>
  duel.query(player, L.MZONE).filter((c) => c && c.position & FACE_UP);

// The best worthwhile Synchro Monster of the Extra Deck for these monsters, as { card, materials }.
function bestSynchro(duel, player, monsters) {
  return duel
    .query(player, L.EXTRA)
    .filter((c) => c && isSynchro(duel, c))
    .sort((a, b) => worth(duel, b) - worth(duel, a))
    .map((card) => ({ card, materials: plan(duel, player, card, monsters) }))
    .find((x) => x.materials);
}

// The monsters that will be there after Normal Summoning `c`, its own revival included.
function boardAfter(duel, player, c) {
  const board = [...faceUp(duel, player), c];
  const grave = duel.query(player, L.GRAVE).filter(Boolean);
  const reach = REVIVING_TUNERS[c.code];
  if (reach) {
    const revived = grave
      .filter(
        (x) =>
          typeOf(duel, x) & 1 &&
          !isSynchro(duel, x) &&
          levelOf(duel, x) <= reach,
      )
      .sort((a, b) => levelOf(duel, b) - levelOf(duel, a))[0];
    if (revived) board.push(revived);
  }
  if (board.some((x) => isTuner(duel, x)))
    board.push(...grave.filter((x) => SELF_REVIVERS.has(x.code)));
  return board;
}

// An opponent with an empty field that our attackers already finish needs no Synchro Summon.
function alreadyWins(duel, m) {
  const foes = duel.query(1 - m.player, L.MZONE).some(Boolean);
  const damage = faceUp(duel, m.player)
    .filter((c) => c.position & 1)
    .reduce((sum, c) => sum + (c.attack || 0), 0);
  return m.to_bp && !foes && damage >= duel.lp[1 - m.player];
}

// The Main Phase move that makes a Synchro Summon, or brings out the monster one needs; null to play on as usual.
function mainPhaseMove(duel, m) {
  const p = m.player;
  const idle = (action, index) => ({ type: R.SELECT_IDLECMD, action, index });
  if (
    !duel.query(p, L.EXTRA).some((c) => c && isSynchro(duel, c)) ||
    alreadyWins(duel, m)
  )
    return null;
  const offered = m.special_summons
    .map((c, index) => ({ c, index }))
    .filter((x) => isSynchro(duel, x.c) && x.c.location === L.EXTRA)
    .sort((a, b) => worth(duel, b.c) - worth(duel, a.c));
  for (const { c, index } of offered) {
    const materials = plan(duel, p, c, faceUp(duel, p));
    if (!materials) continue;
    duel.synchroMaterials = materials.map((x) => x.sequence);
    return idle(I.SELECT_SPECIAL_SUMMON, index);
  }
  const ready = m.summons
    .map((c, index) => ({
      index,
      made:
        levelOf(duel, c) <= NO_TRIBUTE_LEVEL &&
        bestSynchro(duel, p, boardAfter(duel, p, c)),
    }))
    .filter((x) => x.made)
    .sort((a, b) => worth(duel, b.made.card) - worth(duel, a.made.card))[0];
  if (ready) return idle(I.SELECT_SUMMON, ready.index);
  const reviver = m.activates.findIndex(
    (c) => SELF_REVIVERS.has(c.code) && c.location === L.GRAVE,
  );
  if (
    reviver >= 0 &&
    bestSynchro(duel, p, [...faceUp(duel, p), m.activates[reviver]])
  )
    return idle(I.SELECT_ACTIVATE, reviver);
  return null;
}

// The materials of the Synchro Summon just chosen, one prompt at a time.
function materialPick(duel, m) {
  const wanted = duel.synchroMaterials;
  const index = m.select_cards.findIndex(
    (c) =>
      c.controller === m.player &&
      c.location === L.MZONE &&
      wanted.includes(c.sequence),
  );
  if (index >= 0) return { type: R.SELECT_UNSELECT_CARD, index };
  duel.synchroMaterials = null;
  return m.can_finish ? { type: R.SELECT_UNSELECT_CARD, index: null } : null;
}

// The CPU's Synchro decision for prompt `m`, or null when the other rules should answer.
export function synchroDecision(duel, m) {
  if (m.type === M.SELECT_IDLECMD) {
    duel.synchroMaterials = null;
    return mainPhaseMove(duel, m);
  }
  if (m.type === M.SELECT_UNSELECT_CARD && duel.synchroMaterials)
    return materialPick(duel, m);
  return null;
}
