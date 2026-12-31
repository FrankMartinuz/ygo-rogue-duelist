// A tap on the board while the duel plays by itself (summons, attacks, damage, the opponent's moves) runs the rest at
// HURRY_RATE, until the next decision is the player's (user, 2026-12-31: animations short and quick to pass). mobile.js
// asks it: duelDelay divides its waits, and public/animation-speed.js reads presentationHurry for each new animation.
export const HURRY_RATE = 3;

export const hurryRate = () => globalThis.presentationHurry || 1;

// True for a one-shot animation; endless ones (a selectable card's glow) keep their pace.
const ends = (animation) =>
  animation.effect?.getTiming?.().iterations !== Infinity;

// Speeds up what is running. waits: the duelDelay records ({remaining, stop(), start(), timer}). True when it began.
export function startHurry(waits, animations = document.getAnimations()) {
  if (hurryRate() !== 1) return false;
  globalThis.presentationHurry = HURRY_RATE;
  for (const wait of waits) {
    const running = wait.timer !== null;
    wait.stop();
    wait.remaining /= HURRY_RATE;
    if (running) wait.start();
  }
  for (const animation of animations)
    if (ends(animation)) animation.playbackRate *= HURRY_RATE;
  return true;
}
// The game answers some of the player's prompts by itself (chain responses): the hurry ends only when one stays open.
const DECISION_MS = 250;
let ending = null;
export function keepHurry() {
  clearTimeout(ending);
}
export function endHurrySoon() {
  keepHurry();
  ending = setTimeout(endHurry, DECISION_MS);
}
export function endHurry() {
  keepHurry();
  globalThis.presentationHurry = 1;
}
// Presses that hurry the duel: anywhere on the board and the hands, never on a prompt, a menu or a window.
export const hurriesDuel = (target) =>
  !!target?.closest?.(".duel .field-wrap, .duel .hand, .duel .enemy-hand") &&
  !target.closest(
    "dialog, .prompt, .selection-dialog, .field-selection, .field-reaction, .reaction-prompt, .answer-row, .panel-prompt, .phases, .duel-end",
  );
