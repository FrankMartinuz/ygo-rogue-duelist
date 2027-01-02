// The opponent screen as a road to travel (user, 2027-01-02: "a road to travel, like Slay the Spire", with a better bike):
// the player's bike at the foot, the opponents it can reach now as signs on their own branches, and beyond them the next
// duels, the shops between them, the events and the boss, as the run's road holds them (road-model.js, game/run/
// route_map.py). The picked opponent's name, rewards and buttons stand below. Dragging, the wheel and the arrows look
// further ahead. mobile.js and tag-ui.js call mountRouteLanes after they draw the screen; the .opponent sections stay as
// encounter-reveal.js wrote them, and only the picked one shows.
import { pageRect } from "../ui/ui-zoom.js";
import { BIKE_ART } from "./bike-art.js";
import { bossTone } from "./boss-scene.js";

// The city, drawn around the point where the road ends (0,0) for a scene CITY_WIDTH wide.
const CITY_WIDTH = 1440;
const PYRAMID = 172; // its height, with some sky over it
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
// The picture in depth: a row of stops stands `away` rows from the bike. 0 is the bike, 1 the opponents to choose from.
const GROUND = 0.97; // where the bike stands, as a share of the height
const SKYLINE = 0.19; // where the road meets the city
const ROW_SHRINK = 0.72; // each row takes this share of the one before, up the picture
const SIZE_SHRINK = 0.8;
const WIDTH_SHRINK = 0.95;
const ROWS_SEEN = 3; // fitted between the bike and the city
const ROAD_HALF = 0.47;
const ROAD_HALF_MOST = 540;
const PHONE_WIDTH = 700;
const SIGN = { phone: 84, wide: 112 };
const BOSS_SIGN = 1.45;
const SMALL = 0.5; // events and shops ahead, next to a duel's sign
const GAP = 8;

export function roadGeometry(width, height) {
  const reach = (away) => (1 - ROW_SHRINK ** away) / (1 - ROW_SHRINK),
    step = ((GROUND - SKYLINE) * height) / reach(ROWS_SEEN),
    half = Math.min(width * ROAD_HALF, ROAD_HALF_MOST),
    sign = width > PHONE_WIDTH ? SIGN.wide : SIGN.phone,
    y = (away) => height * GROUND - step * reach(away),
    spread = (away) => half * WIDTH_SHRINK ** away;
  return {
    y,
    x: (place, away) => width / 2 + place * spread(away),
    // A sign never touches its neighbour, however many share the row.
    size: (away, stops, boss = false) =>
      Math.min(
        sign * SIZE_SHRINK ** away * (boss ? BOSS_SIGN : 1),
        (spread(away) * 2) / stops - GAP,
        // Nor the row above it, in a low picture.
        step * ROW_SHRINK ** away * (boss ? 1.25 : 0.85),
      ),
    road: (away) => (sign / 5) * SIZE_SHRINK ** away,
  };
}
// Where stop `index` of `count` stands across the road, from -1 to 1.
export const placeOf = (index, count) =>
  count < 2 ? 0 : ((index + 0.5) / count) * 2 - 1;

const round = (n) => Math.round(n * 10) / 10;
const CURVE = 8;
// A road from one place to another as a closed band, straight at both ends.
function band(geometry, from, to, thickness = 1) {
  const line = [],
    left = [],
    right = [];
  for (let k = 0; k <= CURVE; k++) {
    const part = k / CURVE,
      away = from.away + (to.away - from.away) * part,
      turn = part * part * (3 - 2 * part);
    line.push([
      geometry.x(from.place + (to.place - from.place) * turn, away),
      geometry.y(away),
      (geometry.road(away) * thickness) / 2,
    ]);
  }
  line.forEach(([x, y, half], k) => {
    const [ax, ay] = line[Math.max(0, k - 1)],
      [bx, by] = line[Math.min(CURVE, k + 1)],
      long = Math.hypot(bx - ax, by - ay) || 1,
      dx = ((ay - by) / long) * half,
      dy = ((bx - ax) / long) * half;
    left.push(`${round(x - dx)} ${round(y - dy)}`);
    right.unshift(`${round(x + dx)} ${round(y + dy)}`);
  });
  return `M${[...left, ...right].join("L")}Z`;
}

const AHEAD_MOST = 3.35; // rows further than this are behind the city
const BEHIND_MOST = -0.9;
const EVENT_AWAY = 0.52; // an event stands on the way to its row
const EVENT_AHEAD = 0.6;
const EVENT_SIDE = 0.74;
const SHOP_AWAY = 0.5; // the shop comes after a duel
const BIKE_SIDE_MOST = 0.42;
const TURN = 0.12; // how far to a side a stop is before the bike turns to it
const ARRIVE_MS = 620;
const SWAP_MS = 260;
const DRAG_ROW = 110; // pixels dragged for one row
const esc = (text) =>
  String(text ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const picture = (name) => `assets/icons/pixel/action-${name}.png`;

// page: the .route-page element. The opponent picked before a redraw (a reveal, for one) stays picked; else `start`, the
// id of an opponent. badges: markup for the corner of an opponent's sign, by id (who picked it, in a Tag run). road: the
// rows around this screen (road-model.js); without one the picture shows this screen's opponents alone. rider: the
// player's portrait, whose main colour the bike takes.
let lastPicked = null;
let lastRow = null;
export function mountRouteLanes(
  page,
  { start = null, badges = {}, road = null, rider = "" } = {},
) {
  const routes = page?.querySelector(".routes"),
    lanes = [...(routes?.querySelectorAll(":scope > .opponent") || [])];
  if (!lanes.length) return;
  routes.classList.add("route-lanes");
  const laneOf = (id) =>
      lanes.findIndex((lane) => lane.dataset.encounter === String(id)),
    eventLane = lanes.findIndex((lane) =>
      lane.classList.contains("crossroads-event"),
    ),
    rivals = lanes.filter((lane, index) => index !== eventLane),
    here = road?.here ?? 0,
    rows = road?.rows || [
      { stops: rivals.map((lane) => ({ id: lane.dataset.encounter })) },
    ],
    // The stop the bike stands at, in the row before this one.
    from = here ? Math.max(0, rows[here - 1].taken ?? 0) : 0,
    bikePlace = here
      ? Math.max(
          -BIKE_SIDE_MOST,
          Math.min(BIKE_SIDE_MOST, placeOf(from, rows[here - 1].stops.length)),
        )
      : 0,
    eventPlace = bikePlace < -0.1 ? EVENT_SIDE : -EVENT_SIDE;
  let picked = Math.max(0, laneOf(lastPicked));
  if (laneOf(lastPicked) < 0) picked = Math.max(0, laneOf(start));

  const scene = document.createElement("div");
  scene.className = "road-scene";
  const signFor = (lane, index) => {
    const icon = lane
        .querySelector(".boost-icon, .event-icon img")
        ?.getAttribute("src"),
      portrait = lane
        .querySelector(".encounter-hero > img")
        ?.getAttribute("src"),
      label = (
        lane.querySelector(".shop-category b") ||
        lane.querySelector(".encounter-hero h2")
      )?.textContent,
      name = lane.querySelector(".encounter-hero h2")?.textContent;
    return `<button type="button" class="road-sign${index === eventLane ? " event-stop" : ""}${portrait ? " known" : ""}" data-lane="${index}" aria-label="${esc([name, label].filter((text, i, all) => text && all.indexOf(text) === i).join(" · ") || index + 1)}"><span>${portrait ? `<img class="sign-portrait" src="${portrait}" alt="">` : ""}${icon ? `<img class="sign-icon" src="${icon}" alt="">` : ""}</span><b>${esc(label || index + 1)}</b>${badges[lane.dataset.encounter] || ""}</button>`;
  };
  // Everything that is not a choice now: later duels, shops, events and bosses. Tapped, each says what it is.
  const further = [];
  rows.forEach((row, r) => {
    if (r < here) return;
    row.stops.forEach((stop, i) => {
      if (r === here && laneOf(stop.id) >= 0) return;
      further.push({
        away: r - here + 1,
        place: placeOf(i, row.stops.length),
        stops: row.stops.length,
        row: r,
        index: i,
        boss: row.boss,
        kind: row.boss ? "boss" : "duel",
        icon: stop.icon || picture(row.boss ? "skull" : "battle"),
        portrait: stop.portrait,
        note: stop.note || (row.boss ? "Boss Duel" : "Duel"),
      });
    });
    if (r > here)
      for (const parent of row.event || [])
        further.push({
          away: r - here + EVENT_AHEAD,
          place: placeOf(parent, rows[r - 1].stops.length),
          stops: 6,
          small: true,
          row: r,
          parent,
          kind: "event",
          note: "An event waits on this road",
        });
    if (r >= here && r + 1 < rows.length && row.shop !== false)
      further.push({
        away: r - here + 1 + SHOP_AWAY,
        place: 1,
        stops: 6,
        small: true,
        kind: "shop",
        icon: "assets/ui/coins.png",
        note: "Shop after the duel",
      });
  });
  scene.innerHTML = `<svg class="road-city" aria-hidden="true"></svg><svg class="road-picture" aria-hidden="true"></svg><div class="road-further">${further
    .map(
      (stop, i) =>
        `<button type="button" class="road-stop ${stop.kind}" data-further="${i}" aria-label="${esc(stop.note)}"><span>${stop.portrait ? `<img class="sign-portrait" src="${stop.portrait}" alt="">` : stop.icon ? `<img src="${stop.icon}" alt="">` : "?"}</span></button>`,
    )
    .join(
      "",
    )}</div><div class="road-signs">${lanes.map(signFor).join("")}</div><div class="own-bike" aria-hidden="true">${Object.entries(
    BIKE_ART,
  )
    .map(([pose, art]) => art.replace("<svg", `<svg data-pose="${pose}"`))
    .join(
      "",
    )}</div><p class="road-note" role="status" hidden></p>${rows.length > here + 1 ? `<div class="road-look"><button type="button" data-look="1" aria-label="Look further ahead" title="Look further ahead">▲</button><button type="button" data-look="-1" aria-label="Back to the bike" title="Back to the bike" hidden>▼</button></div>` : ""}`;
  const one = (selector) => scene.querySelector(selector),
    signs = [...scene.querySelectorAll(".road-sign")],
    markers = [...scene.querySelectorAll(".road-stop")],
    bike = one(".own-bike");
  if (rider)
    bossTone(rider).then((tone) => {
      bike.dataset.tone = tone;
    });
  routes.before(scene);

  // Places of this screen's choices: the links of the road, or side by side.
  const inRow = rows[here].stops,
    place = (index) => {
      if (index === eventLane) return eventPlace;
      const id = lanes[index].dataset.encounter,
        at = inRow.findIndex((stop) => String(stop.id) === id);
      return at < 0
        ? placeOf(rivals.indexOf(lanes[index]), rivals.length)
        : placeOf(at, inRow.length);
    },
    stopOf = (index) =>
      inRow.findIndex(
        (stop) => String(stop.id) === lanes[index].dataset.encounter,
      ),
    ahead = rows.length - here;
  // camera: rows travelled from the bike, 0 at rest.
  let camera = 0;
  const furthest = Math.max(0, ahead - 2);

  function drawRoads(geometry, width, height) {
    const layers = { off: "", road: "", lit: "", line: "", shop: "" },
      draw = (a, b, state) => {
        const from = { ...a, away: a.away - camera },
          to = { ...b, away: b.away - camera };
        if (from.away > ROWS_SEEN - 0.05 || to.away < BEHIND_MOST) return;
        // What lies beyond the city is cut there.
        if (to.away > AHEAD_MOST) {
          const part = (AHEAD_MOST - from.away) / (to.away - from.away);
          to.place = from.place + (to.place - from.place) * part;
          to.away = AHEAD_MOST;
        }
        layers[state] += band(geometry, from, to);
        if (state === "lit") layers.line += band(geometry, from, to, 0.16);
      },
      bikeAt = { away: 0, place: bikePlace },
      pickedStop = stopOf(picked);
    lanes.forEach((lane, index) => {
      const to = { away: 1, place: place(index) },
        state = index === picked ? "lit" : "road";
      if (index === eventLane)
        draw(bikeAt, { away: EVENT_AWAY, place: eventPlace }, state);
      else draw(bikeAt, to, state);
    });
    for (let r = here + 1; r < rows.length; r++)
      (rows[r].links || []).forEach(([first, last], parent) => {
        const open =
          r > here + 1 ||
          pickedStop < 0 ||
          inRow.length === 0 ||
          parent === pickedStop;
        for (let stop = first; stop <= last; stop++)
          draw(
            {
              away: r - here,
              place: placeOf(parent, rows[r - 1].stops.length),
            },
            { away: r - here + 1, place: placeOf(stop, rows[r].stops.length) },
            r === here + 1 && open && pickedStop >= 0
              ? "lit"
              : open
                ? "road"
                : "off",
          );
      });
    if (ahead === 1)
      // Nothing known beyond this row: the roads go on to the city.
      lanes.forEach((lane, index) => {
        if (index !== eventLane)
          draw(
            { away: 1, place: place(index) },
            { away: AHEAD_MOST, place: 0 },
            index === picked ? "lit" : "road",
          );
      });
    for (const stop of further)
      if (stop.kind === "shop") {
        const away = stop.away - camera;
        if (away > BEHIND_MOST && away < AHEAD_MOST - 0.2)
          layers.shop += `M${round(geometry.x(-1, away))} ${round(geometry.y(away))}H${round(geometry.x(1, away))}v2H${round(geometry.x(-1, away))}Z`;
      }
    const svg = one(".road-picture");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.innerHTML = `<path class="stripe" d="${layers.shop}"/><path class="off" d="${layers.off}"/><path class="road" d="${layers.road}"/><path class="lit" d="${layers.lit}"/><path class="lit-line" d="${layers.line}"/>`;
  }

  function put(element, geometry, { place: at, away, stops, boss, small }) {
    const near = away - camera,
      seen = near > BEHIND_MOST && near < AHEAD_MOST,
      size = seen
        ? Math.max(18, geometry.size(near, stops, boss) * (small ? SMALL : 1))
        : 0;
    element.hidden = !seen;
    if (!seen) return;
    element.style.left = `${round(geometry.x(at, near))}px`;
    element.style.top = `${round(geometry.y(near))}px`;
    element.style.setProperty("--size", `${round(size)}px`);
    element.style.zIndex = Math.round(100 - near * 10);
  }

  let drawn = "";
  function draw() {
    if (!scene.isConnected && drawn) return watcher.disconnect();
    const box = pageRect(scene),
      width = Math.round(box.width),
      height = Math.round(box.height);
    if (!width || !height) return;
    const geometry = roadGeometry(width, height);
    if (drawn !== `${width}x${height}`) {
      const horizon = round(geometry.y(AHEAD_MOST)),
        // As wide as the scene and low enough for the pyramid's tip.
        tall = horizon / PYRAMID,
        wide = Math.max(tall, width / CITY_WIDTH),
        city = one(".road-city");
      city.setAttribute("viewBox", `0 0 ${width} ${height}`);
      city.innerHTML = `<g transform="translate(${width / 2} ${horizon}) scale(${round(wide * 100) / 100} ${round(tall * 100) / 100})">${CITY}</g><path class="ground" d="M0 ${horizon}H${width}V${height}H0Z"/>`;
      drawn = `${width}x${height}`;
    }
    drawRoads(geometry, width, height);
    const stops = inRow.length;
    scene.classList.toggle(
      "with-names",
      geometry.size(1, stops) >= 62 && stops <= (width > PHONE_WIDTH ? 6 : 4),
    );
    const pickedStop = stopOf(picked);
    signs.forEach((sign, index) => {
      put(sign, geometry, {
        place: place(index),
        away: index === eventLane ? EVENT_AWAY : 1,
        stops: index === eventLane ? 6 : stops,
      });
      sign.setAttribute("aria-pressed", index === picked);
      lanes[index].classList.toggle("picked-lane", index === picked);
    });
    further.forEach((stop, i) => {
      put(markers[i], geometry, stop);
      const next = rows[here + 1],
        reach =
          stop.row !== here + 1 || pickedStop < 0 || !next?.links?.[pickedStop]
            ? stop.row !== here
            : stop.kind === "event"
              ? stop.parent === pickedStop
              : stop.index >= next.links[pickedStop][0] &&
                stop.index <= next.links[pickedStop][1];
      markers[i].classList.toggle("off", stop.kind !== "shop" && !reach);
    });
    put(bike, geometry, { place: bikePlace, away: 0, stops: 1 });
    bike.style.zIndex = 50;
    // It ends below the signs of the first row.
    bike.style.setProperty(
      "--tall",
      `${round(geometry.y(0) - geometry.y(1) - geometry.size(1, stops) / 2 - 14)}px`,
    );
    const side = place(picked) - bikePlace;
    bike.dataset.pose = side < -TURN ? "left" : side > TURN ? "right" : "ahead";
    const back = one('[data-look="-1"]'),
      on = one('[data-look="1"]');
    if (back) back.hidden = camera < 0.05;
    if (on) on.hidden = camera > furthest - 0.05 || !furthest;
  }

  // ---- Looking ahead, and the bike's ride ----
  const note = (text) => {
    const line = one(".road-note");
    line.hidden = !text;
    line.textContent = text || "";
  };
  let gliding = 0;
  function glide(to, ms = SWAP_MS * 2) {
    note("");
    cancelAnimationFrame(gliding);
    const from = camera,
      goal = Math.max(-1, Math.min(furthest, to));
    if (still()) {
      camera = goal;
      return draw();
    }
    const begun = performance.now(),
      step = (now) => {
        const part = Math.min(1, Math.max(0, (now - begun) / ms));
        camera = from + (goal - from) * (1 - (1 - part) ** 3);
        draw();
        if (part < 1 && scene.isConnected)
          gliding = requestAnimationFrame(step);
      };
    gliding = requestAnimationFrame(step);
  }
  let drag = null,
    dragged = false;
  if (furthest) {
    scene.addEventListener("pointerdown", (event) => {
      if (event.button) return;
      dragged = false;
      drag = { y: event.clientY, from: camera, id: event.pointerId };
    });
    scene.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const moved = event.clientY - drag.y;
      if (!dragged && Math.abs(moved) < 8) return;
      if (!dragged) {
        dragged = true;
        note("");
        cancelAnimationFrame(gliding);
        scene.setPointerCapture(event.pointerId);
      }
      camera = Math.max(0, Math.min(furthest, drag.from + moved / DRAG_ROW));
      draw();
    });
    for (const end of ["pointerup", "pointercancel"])
      scene.addEventListener(end, () => {
        drag = null;
        // The click of a finished drag is not a choice.
        if (dragged) setTimeout(() => (dragged = false));
      });
    scene.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        cancelAnimationFrame(gliding);
        camera = Math.max(
          0,
          Math.min(furthest, camera - event.deltaY / (DRAG_ROW * 2)),
        );
        draw();
      },
      { passive: false },
    );
  }
  scene.addEventListener("click", (event) => {
    if (dragged) return;
    const look = event.target.closest("[data-look]"),
      stop = event.target.closest("[data-further]"),
      sign = event.target.closest("[data-lane]");
    if (look) return glide(Number(look.dataset.look) > 0 ? camera + 2 : 0);
    if (stop) return note(further[stop.dataset.further].note);
    note("");
    if (!sign) return;
    const before = picked;
    picked = Number(sign.dataset.lane);
    lastPicked = lanes[picked].dataset.encounter;
    draw();
    if (picked !== before && !still()) {
      const side = Math.sign(place(picked) - place(before)) || 1;
      lanes[picked].animate(
        [
          { opacity: 0, translate: `${side * 28}px 0` },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: SWAP_MS, easing: "cubic-bezier(.2,.7,.3,1)" },
      );
      bike.animate(
        [{ scale: "1" }, { scale: "1.05", offset: 0.4 }, { scale: "1" }],
        { duration: SWAP_MS, easing: "ease-in-out" },
      );
    }
  });
  const watcher = new ResizeObserver(draw);
  watcher.observe(scene);
  draw();
  // A new row: the bike rides up to it.
  const key = road?.key ?? null;
  if (key !== null && key !== lastRow && !still()) {
    camera = -0.7;
    draw();
    glide(0, ARRIVE_MS);
  }
  lastRow = key;
}
