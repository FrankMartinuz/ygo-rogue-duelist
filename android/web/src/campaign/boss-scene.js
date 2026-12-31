// The boss screen (mockup approved 2026-12-31): the boss stands large in front of beams of light in the boss's own colour,
// with the name, curses, rewards and buttons below, or beside it on wide screens. mobile.js calls mountBossScene after it
// draws the screen; encounter-reveal.js uses the same beams and colour for the boss's entrance.
export const BOSS_TONES = ["red", "gold", "green", "blue", "purple"];
const DEFAULT_TONE = "red";
// Where each tone sits on the colour wheel (degrees), and how large the portrait is read (pixels).
const TONE_HUES = { red: 350, gold: 44, green: 130, blue: 212, purple: 275 };
const SAMPLE = 64;
// Skin and wood: hues that say nothing about whose portrait it is, unless they are strong.
const SKIN = { from: 8, to: 42, strong: 0.7 };

// The tone that fills most of a portrait. pixels: r, g, b, a in turn, as canvas gives them.
export function toneOf(pixels) {
  const weight = {};
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 200) continue;
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]].map(
        (value) => value / 255,
      ),
      high = Math.max(r, g, b),
      range = high - Math.min(r, g, b),
      saturation = high ? range / high : 0;
    if (saturation < 0.25 || high < 0.15) continue;
    const turn =
        high === r
          ? (g - b) / range
          : high === g
            ? 2 + (b - r) / range
            : 4 + (r - g) / range,
      hue = (turn * 60 + 360) % 360;
    if (hue > SKIN.from && hue < SKIN.to && saturation < SKIN.strong) continue;
    const away = (tone) => {
        const gap = Math.abs(TONE_HUES[tone] - hue);
        return Math.min(gap, 360 - gap);
      },
      tone = BOSS_TONES.reduce((best, next) =>
        away(next) < away(best) ? next : best,
      );
    weight[tone] = (weight[tone] || 0) + saturation;
  }
  return (
    Object.keys(weight).sort((a, b) => weight[b] - weight[a])[0] || DEFAULT_TONE
  );
}

const known = new Map();
// The tone of the portrait at src; the default one when the picture cannot be read.
export function bossTone(src) {
  if (!known.has(src))
    known.set(
      src,
      (async () => {
        try {
          const picture = new Image();
          picture.src = src;
          await picture.decode();
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = SAMPLE;
          const pen = canvas.getContext("2d", { willReadFrequently: true });
          pen.imageSmoothingQuality = "high";
          pen.drawImage(picture, 0, 0, SAMPLE, SAMPLE);
          return toneOf(pen.getImageData(0, 0, SAMPLE, SAMPLE).data);
        } catch {
          return DEFAULT_TONE;
        }
      })(),
    );
  return known.get(src);
}
export const paintBossTone = async (element, src) => {
  element.dataset.bossTone = await bossTone(src);
};

// Beams of light, a pyramid and the floor, drawn 400 x 400.
export const BOSS_BEAMS =
  '<svg class="boss-beams" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="beams" d="M200 190L-60-40H20ZM200 190L110-40H160ZM200 190L240-40H290ZM200 190L380-40H460ZM200 190L460 120V190ZM200 190L-60 120V190ZM200 190L-60 300V380ZM200 190L460 300V380Z"/><path class="stone-lit" d="M200 60L330 290H70Z"/><path class="stone" d="M200 60L330 290H225Z"/><path class="tip" d="M200 60L231 115H169Z"/><path class="floor" d="M0 330L200 280L400 330V400H0Z"/></svg>';

// Curses say their name.
export function nameCurses(boss) {
  for (const curse of boss.querySelectorAll(".curse-icon")) {
    const name = document.createElement("span");
    name.className = "curse-name";
    name.textContent = curse.getAttribute("aria-label");
    curse.append(name);
  }
}

// page: the .route-page element of a boss duel. Returns false when it does not show exactly one boss.
export function mountBossScene(page) {
  const routes = page?.querySelector(".routes"),
    bosses = [...(routes?.querySelectorAll(":scope > .opponent") || [])],
    portrait = bosses[0]?.querySelector(".encounter-hero > img");
  if (bosses.length !== 1 || !portrait) return false;
  const boss = bosses[0],
    src = portrait.getAttribute("src"),
    scene = document.createElement("div");
  scene.className = "boss-scene";
  scene.innerHTML = BOSS_BEAMS;
  const figure = document.createElement("img");
  figure.className = "boss-figure";
  figure.src = src;
  figure.alt = "";
  scene.append(figure);
  const banner = page.querySelector(":scope > .boss-banner");
  if (banner) scene.append(banner);
  routes.before(scene);
  page.classList.add("boss-page");
  routes.classList.add("route-lanes");
  boss.classList.add("picked-lane");
  // The reroll stands beside the deck button.
  nameCurses(boss);
  const economy = page.querySelector(":scope > .boss-economy");
  if (economy) boss.querySelector("button.primary").before(economy);
  paintBossTone(page, src);
  return true;
}
