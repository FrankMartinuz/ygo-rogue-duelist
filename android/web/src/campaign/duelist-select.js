// The duelist screen's parts (mockup approved 2026-12-31): the boss marks in the header and the locked challenge loadout
// as a row with its progress. mobile.js calls mountDuelistSelect after it draws the screen or its details panel; the
// layout is styles/mobile/_60-duelist-select.scss.
import { CHALLENGE_VARIANT } from "./loadouts.js";
import { MARK_ICON } from "./boss-marks.js";

const LOCK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

export function mountDuelistSelect(page, { marks } = {}) {
  if (!page) return;
  const tools = page.querySelector(":scope > header .tools");
  let chip = tools?.querySelector(".marks-chip");
  if (tools && !chip && Number.isFinite(marks)) {
    chip = document.createElement("span");
    chip.className = "marks-chip";
    chip.innerHTML = `${MARK_ICON}<b></b>`;
    tools.prepend(chip);
  }
  if (chip) {
    chip.querySelector("b").textContent = marks;
    chip.setAttribute("aria-label", `Boss marks: ${marks}`);
  }
  // The locked challenge loadout: its button and its line become one row.
  const line = page.querySelector(
      `.variant-selector > small[data-variant="${CHALLENGE_VARIANT}"]`,
    ),
    button = page.querySelector(
      `.variant-selector > button[data-variant="${CHALLENGE_VARIANT}"]`,
    );
  if (line && button) {
    line.classList.add("loadout-challenge");
    line.innerHTML = `${LOCK}<span><b>${button.innerHTML}</b><span>${line.querySelector("span").innerHTML}</span></span><em data-no-i18n>${line.dataset.progress}</em>`;
    button.remove();
  }
}
