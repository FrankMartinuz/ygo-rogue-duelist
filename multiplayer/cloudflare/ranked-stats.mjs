// Totals of ranked play (Draft Duels from Quick Match; user, 2027-01-01): wins per character, duels in the last 24 hours, the
// highest believable rating and the average one. Only totals and the two ratings of each of the last duels are kept: no
// player ID, name, room or time of a single duel. The Draft object (collector.mjs DraftRegistry) counts into them and
// saves them under RANKED_KEY; adminRoute (admin.mjs) hands out rankedReport() to the maintainer, who reads it with
// tools/ranked_stats.mjs.
import { START_RATING } from "../../android/web/src/draft/draft-rating.js";

export const RANKED_KEY = "ranked-stats";
// Duels are counted in blocks of ten minutes, so "the last 24 hours" is exact to ten minutes.
const BLOCK_MS = 10 * 60 * 1000;
const DAY_BLOCKS = (24 * 60 * 60 * 1000) / BLOCK_MS;
// Ratings come from the players' devices, where they can be edited. A set moves a rating by 32 points at most, so a climb
// leaves ratings all the way up. One more than this many points above every lower rating was not played for.
const BELIEVABLE_GAP = 300;
// Ratings are kept in steps of this many points, each with the highest rating seen in it.
const RATING_STEP = 25;
// The average rating is taken over this many duels, the newest ones (user, 2027-01-02).
const AVERAGE_DUELS = 1000;

/** The saved totals, or empty ones. */
export function rankedStats(saved, now = Date.now()) {
  return {
    since: now,
    duels: 0, // finished duels with a winner
    draws: 0,
    sets: 0, // matches that changed ratings
    characters: {}, // character number -> {duels: {won, lost}, sets: {won, lost}}
    blocks: {}, // number of the ten minutes -> duels finished in it
    ratings: {}, // step -> the highest rating seen in it
    recent: [], // both ratings of each of the last AVERAGE_DUELS duels, oldest first
    ...saved,
  };
}

const blockOf = (now) => Math.floor(now / BLOCK_MS);

function countCharacter(stats, character, kind, won) {
  if (!Number.isInteger(character)) return;
  const row = (stats.characters[character] ??= {
    duels: { won: 0, lost: 0 },
    sets: { won: 0, lost: 0 },
  });
  row[kind][won ? "won" : "lost"]++;
}

function dropOldBlocks(stats, now) {
  const oldest = blockOf(now) - DAY_BLOCKS;
  for (const block of Object.keys(stats.blocks))
    if (Number(block) <= oldest) delete stats.blocks[block];
}

/** Counts one duel. `players` are the two {character, elo} by seat; `winner` is a seat, or 2 for a draw. */
export function countDuel(stats, players, winner, now = Date.now()) {
  dropOldBlocks(stats, now);
  const block = blockOf(now);
  stats.blocks[block] = (stats.blocks[block] || 0) + 1;
  stats.recent.push(players.map((player) => player.elo));
  stats.recent.splice(0, stats.recent.length - AVERAGE_DUELS);
  if (winner !== 0 && winner !== 1) {
    stats.draws++;
    return;
  }
  stats.duels++;
  players.forEach((player, seat) =>
    countCharacter(stats, player.character, "duels", seat === winner),
  );
}

/** Counts one decided match, the one result that changes ratings, and the ratings both players came with. */
export function countSet(stats, players, winner) {
  stats.sets++;
  players.forEach((player, seat) => {
    countCharacter(stats, player.character, "sets", seat === winner);
    if (!Number.isInteger(player.elo)) return;
    const step = Math.floor(player.elo / RATING_STEP);
    stats.ratings[step] = Math.max(stats.ratings[step] || 0, player.elo);
  });
}

/** {highest, ignored}: the highest believable rating (null before the first set), and the ratings above it. */
export function highestRating(ratings) {
  const seen = Object.values(ratings).sort((a, b) => a - b);
  if (!seen.length) return { highest: null, ignored: [] };
  let reached = START_RATING;
  let count = 0;
  for (const rating of seen) {
    if (rating - reached > BELIEVABLE_GAP) break;
    reached = Math.max(reached, rating);
    count++;
  }
  const believed = seen.slice(0, count);
  return { highest: believed.at(-1) ?? null, ignored: seen.slice(count) };
}

/**
 * {average, duels}: the average rating in the last duels (null without any). A player counts once per duel, so someone who
 * plays more weighs more. Ratings highestRating() does not believe are left out.
 */
function averageRating(recent, ignored) {
  const cheatedFrom = Math.min(Infinity, ...ignored);
  const ratings = recent
    .flat()
    .filter((rating) => Number.isInteger(rating) && rating < cheatedFrom);
  const sum = ratings.reduce((total, rating) => total + rating, 0);
  return {
    average: ratings.length ? Math.round(sum / ratings.length) : null,
    duels: recent.length,
  };
}

/** What the maintainer's tool shows. */
export function rankedReport(stats, now = Date.now()) {
  const current = structuredClone(stats);
  dropOldBlocks(current, now);
  const { blocks, ratings, recent, ...totals } = current;
  const rating = highestRating(ratings);
  return {
    ...totals,
    last24h: Object.values(blocks).reduce((sum, duels) => sum + duels, 0),
    rating: { ...rating, ...averageRating(recent, rating.ignored) },
  };
}
