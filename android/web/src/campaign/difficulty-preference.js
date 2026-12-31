// Which Challenge Levels and alternate loadouts a profile has unlocked, and which level the menu remembers.
// Imported by mobile.js, draft-ui.js, tag-ui.js, loadouts.js and draft-character-select.js. profile is the campaign
// profile: character_levels {character: highest level beaten}, character_last_levels, run_history entries.
import { levelText } from "./challenge-level.js";
// True when the alternate loadout of `character` is open: the debug code, level 2 beaten, or a Level -1 (no relics) win.
const ALTERNATE_UNLOCK_LEVEL = 2; // beating this Challenge Level opens the alternate loadout
const SHARED_CLEARS = 1; // different duelists that must beat a level to open the next for everyone
const SHARED_START_CAP = 6; // the highest level sharing opens; mods' levels above it are earned by each duelist
const TOP_LEVEL = 6; // highest built-in Challenge Level
export function alternateUnlocked(profile, character) {
  // Testing Code "alteregos" (debug) unlocks every alternate variant.
  return (
    !!profile.variants_unlocked ||
    (profile.character_levels?.[character] ?? -1) >= ALTERNATE_UNLOCK_LEVEL ||
    (profile.run_history || []).some(
      (run) =>
        run.character === character &&
        run.challenge_level === -1 &&
        run.result === "complete" &&
        run.round >= (run.length || 9),
    )
  );
}
// Shared Challenge Level starts (user, 2026-12-30): once any duelist has beaten Level X, every duelist can start at X+1,
// up to Level 6. Unlocks only: character_levels (the roster colours, "Completed") stay each duelist's own clears.
// Same rule as challenge_levels.shared_start.
export function sharedStart(profile) {
  const levels = Object.values(profile?.character_levels || {})
    .map(Number)
    .filter(Number.isFinite);
  let best = 0;
  for (let level = 0; level <= SHARED_START_CAP; level++)
    if (levels.filter((beaten) => beaten >= level).length >= SHARED_CLEARS)
      best = level + 1;
  return Math.min(SHARED_START_CAP, best);
}
// The highest level that counts as beaten for everyone (-1 if none): the level the menu's note names.
export function sharedBeaten(profile) {
  const levels = Object.values(profile?.character_levels || {})
    .map(Number)
    .filter(Number.isFinite);
  let best = -1;
  for (let level = 0; level <= TOP_LEVEL; level++)
    if (levels.filter((beaten) => beaten >= level).length >= SHARED_CLEARS)
      best = level;
  return best;
}
// The top level is the last level text: 6, or more when a mod adds levels (challenge-level.js levelText, mod-loader.js).
export const unlockedLevel = (profile, character) =>
  Math.min(
    levelText.length - 1,
    Math.max(
      Number(profile?.character_levels?.[character] ?? -1) + 1,
      sharedStart(profile),
    ),
  );
// The level the character screen preselects: the last one played if still allowed, else 0.
// -1 is the no-relics level and needs relicless_unlocked.
export function rememberedLevel(profile, character) {
  const level = Number(profile.character_last_levels?.[character] ?? 0),
    max = unlockedLevel(profile, character);
  return Number.isInteger(level) &&
    (level === -1 ? profile.relicless_unlocked : level >= 0 && level <= max)
    ? level
    : 0;
}

// Easy mode clears (user, 2026-12-12): a little flower on the character's portrait, like the Level -1 star.
export function hasEasyClear(profile, character) {
  if (profile.testing_all_clears) return true;
  return (profile.run_history || []).some(
    (r) =>
      Number(r.character) === Number(character) &&
      r.easy &&
      r.result === "complete" &&
      r.round >= (r.length || 9),
  );
}
// True when the character beat a Level -1 run (or the debug code testing_all_clears is on).
export function hasReliclessClear(profile, character) {
  if (profile.testing_all_clears) return true;
  return (profile.run_history || []).some(
    (run) =>
      Number(run.character) === Number(character) &&
      run.challenge_level === -1 &&
      run.result === "complete" &&
      run.round >= (run.length || 9),
  );
}
