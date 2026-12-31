// The scene after a duel you won (mockup 26 of 2026-12-31): your duelist in front of beams of light, what the duel came to
// and the way on. mobile.js completeDuel shows it once the result is saved, so leaving here loses nothing.
// Looks: styles/mobile/_66-duel-scenes.scss.
import { BOSS_BEAMS } from "../campaign/boss-scene.js";
import { lossPart } from "../engine/log-lines.js";

/** What the opponent lost, read from the duel's log: { total, biggest }. */
export function damageDone(logs) {
  const losses = logs
    .map(lossPart)
    .filter((line) => line.startsWith("Opponent loses"))
    .map((line) => Number(line.replace(/\D/g, "")));
  return {
    total: losses.reduce((sum, loss) => sum + loss, 0),
    biggest: Math.max(0, ...losses),
  };
}

/** sprite and names are already escaped; figures: [label, value] in order; next: the label of the button. */
export const winSceneMarkup = ({ sprite, figures, next }) =>
  `<div class="win-stage">${BOSS_BEAMS}<img src="${sprite}" alt=""><h1>You win</h1></div><footer><dl>${figures.map(([label, value]) => `<div><dd>${value}</dd><dt>${label}</dt></div>`).join("")}</dl><button type="button" class="win-next">${next}</button></footer>`;

/** Shows the scene until the button (or Enter, Space, Escape) is pressed; ends at once when the page is hidden. */
export function showWinScene(options) {
  if (document.hidden) return Promise.resolve();
  const scene = document.createElement("section");
  scene.className = "encounter-cinematic win-scene";
  scene.setAttribute("aria-label", "You win");
  scene.innerHTML = winSceneMarkup(options);
  document.body.append(scene);
  const button = scene.querySelector(".win-next");
  button.focus({ preventScroll: true });
  return new Promise((resolve) => {
    const leave = () => {
      document.removeEventListener("keydown", key, true);
      scene.remove();
      resolve();
    };
    const key = (event) => {
      if (!["Enter", " ", "Escape"].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      leave();
    };
    document.addEventListener("keydown", key, true);
    button.addEventListener("click", leave);
  });
}
