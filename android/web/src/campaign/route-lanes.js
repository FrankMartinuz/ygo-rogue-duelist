// The opponent screen as a night road that forks: every opponent is a lane, and only the picked lane shows its pack, deck
// and Start buttons. Works for any number of lanes; mobile.js calls mountRouteLanes after it draws the screen.

// A rider seen from behind, leaning into the road. Decoration only.
const RIDER =
  '<svg class="road-rider" viewBox="0 0 120 150" aria-hidden="true" focusable="false"><path class="rider-trail" d="M50 126 38 150H82L70 126Z"/><path class="rider-body" d="M60 14a13 13 0 0 1 13 13l-2 11 17 15 10 22-9 5-12-17-4 24H47l-4-24-12 17-9-5 10-22 17-15-2-11A13 13 0 0 1 60 14Z"/><path class="rider-machine" d="M34 80h52l8 16-14 10v22a20 20 0 0 1-40 0v-22L26 96Z"/><path class="rider-light" d="M44 94h32v6H44Z"/></svg>';

const roadMarkup = `<div class="road" aria-hidden="true"><i class="road-glow"></i><div class="road-plane"><i></i></div>${RIDER}</div>`;

// Marks one lane as picked; the styles open it and close the others.
function pickLane(lanes, picked) {
  for (const lane of lanes)
    lane.classList.toggle("picked-lane", lane === picked);
}

// page: the .route-page element. The lane picked before a redraw (a reveal, for one) stays picked.
let lastPicked = null;
export function mountRouteLanes(page) {
  const routes = page?.querySelector(".routes"),
    lanes = [...(routes?.querySelectorAll(":scope > .opponent") || [])];
  if (!lanes.length) return;
  page.insertAdjacentHTML("afterbegin", roadMarkup);
  routes.classList.add("route-lanes");
  routes.style.setProperty("--lane-count", lanes.length);
  lanes.forEach((lane, index) => lane.style.setProperty("--lane", index));
  const pick = (event) => {
    const lane = event.target.closest(".opponent");
    if (!lane || lane.classList.contains("picked-lane")) return;
    lastPicked = lane.dataset.encounter;
    pickLane(lanes, lane);
  };
  routes.addEventListener("click", pick);
  routes.addEventListener("focusin", pick);
  pickLane(
    lanes,
    lanes.find((lane) => lane.dataset.encounter === lastPicked) || lanes[0],
  );
}
