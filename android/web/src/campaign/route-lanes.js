// The opponent screen as a night road seen from the player's own bike (mockup approved 2026-12-31): one lane and one sign
// per opponent (or event, crossroads-event.js), and the picked opponent's name, rewards and buttons below. Works for any number of lanes; mobile.js calls
// mountRouteLanes after it draws the screen. The .opponent sections stay as encounter-reveal.js wrote them, and only the
// picked one shows.
import { pageRect } from "../ui/ui-zoom.js";

// The city, drawn around the point where the road ends (0,0) for a scene CITY_WIDTH wide.
const CITY_WIDTH = 1440;
const CITY_HEIGHT = 250;
export const CITY = [
  '<path class="far" d="M0 0L-1296-250L-1224-250ZM0 0L-893-250L-821-250ZM0 0L-518-250L-446-250ZM0 0L-173-250L-101-250ZM0 0L115-250L187-250ZM0 0L461-250L533-250ZM0 0L821-250L893-250ZM0 0L1210-250L1282-250Z"/>',
  '<path class="far" d="M-728 0V-63L-674-70V0ZM-679 0V-113L-623-92V0ZM-576 0V-72L-535-54V0ZM-542 0V-61L-476-79V0ZM-409 0V-83L-349-103V0ZM-196 0V-54L-135-40V0ZM-138 0V-130L-100-149V0ZM-105 0V-49L-49-65V0ZM-28 0V-56L35-36V0ZM68 0V-63L116-52V0ZM114 0V-103L150-88V0ZM211 0V-99L249-117V0ZM287 0V-115L341-106V0ZM366 0V-86L416-106V0ZM416 0V-101L477-115V0ZM707 0V-77L743-92V0Z"/>',
  '<path class="spire-lit" d="M0-151.2L-172.8 0H43.2Z"/>',
  '<path class="spire-dark" d="M0-151.2L172.8 0H43.2Z"/>',
  '<path class="tip-lit" d="M0-151.2L-41.5-114.9H10.4Z"/>',
  '<path class="tip-dark" d="M0-151.2L41.5-114.9H10.4Z"/>',
  '<path class="near" d="M-636 0V-54L-576-45V0ZM-490 0V-110L-438-101V0ZM-448 0V-110L-407-103V0ZM-360 0V-126L-315-117V0ZM-319 0V-130L-265-144V0ZM-277 0V-65L-217-76V0ZM-231 0V-133L-192-149V0ZM-61 0V-70L-23-81V0ZM24 0V-95L67-113V0ZM143 0V-88L209-99V0ZM241 0V-52L299-43V0ZM330 0V-88L371-79V0ZM464 0V-131L518-151V0ZM513 0V-106L560-117V0ZM559 0V-121L611-106V0ZM603 0V-108L652-121V0ZM652 0V-131L709-119V0Z"/>',
  '<path class="windows" d="M-622-29h30v4.3h-30ZM-479-85h26v4.3h-26ZM-479-68h26v4.3h-26ZM-479-52h26v4.3h-26ZM-439-85h21v4.3h-21ZM-439-68h21v4.3h-21ZM-350-101h22v4.3h-22ZM-350-85h22v4.3h-22ZM-350-68h22v4.3h-22ZM-307-104h27v4.3h-27ZM-264-40h30v4.3h-30ZM-264-23h30v4.3h-30ZM-223-108h20v4.3h-20ZM-223-92h20v4.3h-20ZM-223-76h20v4.3h-20ZM-53-45h19v4.3h-19ZM-53-29h19v4.3h-19ZM34-70h22v4.3h-22ZM34-54h22v4.3h-22ZM34-38h22v4.3h-22ZM157-63h33v4.3h-33ZM157-47h33v4.3h-33ZM157-31h33v4.3h-33ZM254-27h29v4.3h-29ZM254-11h29v4.3h-29ZM339-63h21v4.3h-21ZM339-47h21v4.3h-21ZM339-31h21v4.3h-21ZM476-106h27v4.3h-27ZM523-81h23v4.3h-23ZM570-95h26v4.3h-26ZM614-83h24v4.3h-24ZM664-106h29v4.3h-29ZM664-90h29v4.3h-29Z"/>',
].join("");
// The player's bike (320 x 128) and the front of a rival's (200 x 90).
const OWN_BIKE = (lp) =>
  `<svg class="own-bike" viewBox="0 0 320 128"><path class="line" d="M96 66 40 44 4 50 0 58 6 62 40 58 92 84ZM224 66 280 44 316 50 320 58 314 62 280 58 228 84Z"/><path class="black" d="M2 49 30 45 32 59 4 63ZM318 49 290 45 288 59 316 63Z"/><path class="red" d="M34 44H39L40 58 36 59ZM286 44H281L280 58 284 59Z"/><path class="mirror" d="M70 40 46 14 74 8 88 34ZM250 40 274 14 246 8 232 34Z"/><path class="surface" d="M71 34 54 17 72 13 82 31ZM249 34 266 17 248 13 238 31Z"/><path class="raised" d="M160 6 108 26 74 58 40 128H160Z"/><path class="line" d="M160 6 212 26 246 58 280 128H160Z"/><path class="action" d="M160 6 108 26 74 58 40 128H50L82 62 112 33 160 14Z"/><path class="action-deep" d="M160 6 212 26 246 58 280 128H270L238 62 208 33 160 14Z"/><path class="ink" d="M160 20 122 34 114 48H206L198 34Z"/><text class="gold" x="160" y="44" text-anchor="middle" font-size="15" font-weight="700" data-no-i18n>${lp}</text><path class="surface" d="M96 52H224L232 93H88Z"/><path class="ink" d="M104 58h20v29h-20ZM127 58h20v29h-20ZM150 58h20v29h-20ZM173 58h20v29h-20ZM196 58h20v29h-20Z"/>${[128.5, 151.5, 197.5].map((x) => `<image href="assets/card-back.jpg" x="${x}" y="59.5" width="17" height="26" preserveAspectRatio="none"/>`).join("")}<path class="blue" d="M88 97H232L233 101H87Z"/><path class="ink" d="M110 108H210L216 128H104Z"/><path class="gold" d="M160 111 172 124H148Z"/><path class="ink" d="M160 116 165 122H155Z"/></svg>`;
const RIVAL_BIKE =
  '<svg class="rival-bike" viewBox="0 0 200 90"><path class="black" d="M84 50H116V84L110 90H90L84 84Z"/><path class="red" d="M100 8 52 18 6 4 30 34 70 60 100 74Z"/><path class="red-deep" d="M100 8 148 18 194 4 170 34 130 60 100 74Z"/><path class="ink" d="M100 20 76 26 86 50 100 58 114 50 124 26Z"/><path class="gold" d="M36 28 70 40 76 50 46 40ZM164 28 130 40 124 50 154 40Z"/></svg>';

// Proportions of the scene, from the mockups (390 x 400 and 1440 x 584).
const HORIZON = 0.42;
const SIGNS_WIDTH = 920;
const ROAD = {
  far: [0.164, 0.132],
  near: [0.69, 0.528],
  rivals: [0.685, 0.726],
};
// A boss alone and two rivals get a narrower road, so a lane never fills the screen.
const NARROW = [1, 0.45, 0.8];
const PHONE_WIDTH = 700;
const DASHES = 6;

// Where the lanes run in a scene of this size. Lane borders are numbered 0 to count, from the left.
export function roadGeometry(width, height, count) {
  const wide = width > PHONE_WIDTH ? 1 : 0,
    horizon = height * HORIZON,
    share = count < NARROW.length ? NARROW[count] : 1,
    far = width * ROAD.far[wide] * share,
    near = width * ROAD.near[wide] * share,
    half = (y) => far + ((near - far) * (y - horizon)) / (height - horizon),
    edge = (border, y) => width / 2 + ((border / count) * 2 - 1) * half(y);
  return { horizon, half, edge, rivalsY: height * ROAD.rivals[wide] };
}

const round = (n) => Math.round(n * 10) / 10;

function roadPaths(width, height, count, picked) {
  const { horizon, half, edge } = roadGeometry(width, height, count),
    strip = (border, top, bottom, thickness) => {
      const a = half(top) * thickness,
        b = half(bottom) * thickness;
      return `M${round(edge(border, top) - a)} ${round(top)}H${round(edge(border, top) + a)}L${round(edge(border, bottom) + b)} ${round(bottom)}H${round(edge(border, bottom) - b)}Z`;
    },
    quad = (from, to) =>
      `M${round(edge(from, horizon))} ${round(horizon)}H${round(edge(to, horizon))}L${round(edge(to, height))} ${height}H${round(edge(from, height))}Z`,
    down = (part) =>
      horizon + (height - horizon) * Math.pow(part / DASHES, 1.7);
  let dashes = "";
  for (let border = 1; border < count; border++)
    for (let k = 0; k < DASHES; k++)
      dashes += strip(border, down(k), down(k + 0.5), 0.006);
  const signs = Math.min(width - 16, SIGNS_WIDTH + 220),
    left = round((width - signs) / 2),
    right = round(width - left),
    feet = round(height * 0.55);
  const scale = Math.max(horizon / CITY_HEIGHT, width / CITY_WIDTH);
  return `<g transform="translate(${width / 2} ${round(horizon)}) scale(${round(scale * 100) / 100})">${CITY}</g><path class="black" d="M0 ${round(horizon)}H${width}V${height}H0Z"/><path class="surface" d="${quad(0, count)}"/><path class="lit" d="${quad(picked, picked + 1)}"/><path class="mirror" d="${dashes}"/><path class="windows" d="${strip(0, horizon, height, 0.012)}${strip(count, horizon, height, 0.012)}"/><path class="blue" d="${strip(picked, horizon, height, 0.012)}${strip(picked + 1, horizon, height, 0.012)}"/><path class="line" d="M${left} 36H${right}V44H${left}ZM${left} 36h8V${feet}h-8ZM${right} 36h-8V${feet}h8Z"/>`;
}

// Changing lane: the rivals slide to their new size and place, the new lane lights up, the bike leans that way and the new
// opponent's panel comes in from that side. The choice counts at once: a second tap does not wait for it.
const CHANGE_MS = 240;
const LEAN_DEGREES = 7;
const LEAN_SHIFT = 0.09;
const PANEL_SHIFT = 28;
function changeLane(scene, panel, before, steps) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const side = Math.sign(steps),
    timing = { duration: CHANGE_MS, easing: "cubic-bezier(.2,.7,.3,1)" };
  scene.querySelectorAll(".road-rival").forEach((rival, index) => {
    const old = before[index],
      now = pageRect(rival);
    if (!old?.width || !now.width) return;
    const dx = old.left + old.width / 2 - now.left - now.width / 2;
    rival.style.transformOrigin = "bottom";
    rival.animate(
      [
        {
          transform: `translateX(-50%) translateX(${round(dx)}px) scale(${old.width / now.width})`,
        },
        { transform: "translateX(-50%)" },
      ],
      timing,
    );
  });
  scene
    .querySelector(".lit")
    ?.animate([{ opacity: 0 }, { opacity: 1 }], timing);
  const bike = scene.querySelector(".own-bike"),
    lean = (part) =>
      `translateX(${-50 + side * LEAN_SHIFT * 100 * part}%) rotate(${side * LEAN_DEGREES * part}deg)`;
  bike.getAnimations().forEach((animation) => animation.cancel());
  bike.animate(
    [
      { transform: lean(0) },
      { transform: lean(1), offset: 0.4 },
      { transform: lean(0) },
    ],
    { duration: CHANGE_MS * 1.6, easing: "ease-in-out" },
  );
  panel.animate(
    [
      { opacity: 0, translate: `${side * PANEL_SHIFT}px 0` },
      { opacity: 1, translate: "0 0" },
    ],
    timing,
  );
}

// page: the .route-page element. The lane picked before a redraw (a reveal, for one) stays picked; else `start`, the id
// of an opponent. badges: markup for the corner of an opponent's sign, by id (who picked it, in a Tag run).
let lastPicked = null;
export function mountRouteLanes(page, { start = null, badges = {} } = {}) {
  const routes = page?.querySelector(".routes"),
    lanes = [...(routes?.querySelectorAll(":scope > .opponent") || [])];
  if (!lanes.length) return;
  routes.classList.add("route-lanes");
  const scene = document.createElement("div");
  scene.className = "road-scene";
  scene.style.setProperty("--lane-count", lanes.length);
  // The signs are the buttons; the rivals on the road are another way to tap the same lanes.
  scene.innerHTML = `<svg class="road-picture" aria-hidden="true"></svg><div class="road-rivals" aria-hidden="true"></div>${OWN_BIKE(page.querySelector(".route-lp b")?.textContent || "")}<div class="road-signs">${lanes
    .map((lane, index) => {
      const icon = lane
        .querySelector(".boost-icon, .event-icon img")
        ?.getAttribute("src");
      return `<button type="button" class="road-sign" data-lane="${index}"><span>${icon ? `<img src="${icon}" alt="">` : ""}<b></b></span>${badges[lane.dataset.encounter] || ""}</button>`;
    })
    .join("")}</div>`;
  scene.querySelector(".own-bike").setAttribute("aria-hidden", "true");
  const signs = [...scene.querySelectorAll(".road-sign")];
  signs.forEach((sign, index) => {
    const lane = lanes[index],
      boost = lane.querySelector(".shop-category b"),
      name = lane.querySelector(".encounter-hero h2");
    sign.querySelector("b").textContent =
      (boost || name)?.textContent || String(index + 1);
  });
  routes.before(scene);

  const laneOf = (id) =>
    lanes.findIndex((lane) => lane.dataset.encounter === String(id));
  let picked = Math.max(0, laneOf(lastPicked));
  if (laneOf(lastPicked) < 0) picked = Math.max(0, laneOf(start));
  const draw = () => {
    if (!scene.isConnected) return watcher.disconnect();
    const box = pageRect(scene),
      width = Math.round(box.width),
      height = Math.round(box.height);
    if (!width || !height) return;
    const picture = scene.querySelector(".road-picture"),
      { edge, half, rivalsY } = roadGeometry(width, height, lanes.length);
    picture.setAttribute("viewBox", `0 0 ${width} ${height}`);
    picture.innerHTML = roadPaths(width, height, lanes.length, picked);
    const most = Math.min(width * 0.32, height * 0.404),
      room = (half(rivalsY) * 2) / lanes.length;
    scene.querySelector(".road-rivals").innerHTML = lanes
      .map((lane, index) => {
        const portrait = lane.querySelector(".encounter-hero > img"),
          event = lane.querySelector(".event-icon img"),
          size = Math.min(
            most * (index === picked ? 1 : 0.8),
            room * (portrait ? 1.1 : 0.8),
          ),
          x = (edge(index, rivalsY) + edge(index + 1, rivalsY)) / 2;
        return `<div class="road-rival${index === picked ? " picked" : ""}${portrait ? "" : event ? " event-stop" : " hidden-rival"}" data-lane="${index}" style="left:${round(x)}px;bottom:${round(height - rivalsY)}px;width:${round(portrait ? size : size * 0.72)}px">${portrait ? `<img src="${portrait.getAttribute("src")}" alt="">${RIVAL_BIKE}` : `<img src="${event?.getAttribute("src") || "assets/card-back.jpg"}" alt="">`}</div>`;
      })
      .join("");
    lanes.forEach((lane, index) => {
      lane.classList.toggle("picked-lane", index === picked);
      signs[index].setAttribute("aria-pressed", index === picked);
    });
  };
  const places = () =>
    [...scene.querySelectorAll(".road-rival")].map((rival) => pageRect(rival));
  scene.addEventListener("click", (event) => {
    const lane = event.target.closest("[data-lane]");
    if (!lane) return;
    const from = picked,
      before = places();
    picked = Number(lane.dataset.lane);
    lastPicked = lanes[picked].dataset.encounter;
    draw();
    if (picked !== from)
      changeLane(scene, lanes[picked], before, picked - from);
  });
  const watcher = new ResizeObserver(draw);
  watcher.observe(scene);
  draw();
}
