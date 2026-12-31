// Boss marks on the duelist screen: the button of a locked duelist that marks can unlock (game/progression/boss_marks.py
// keeps the count and does the spending).

// The Start button of a locked duelist with a price: buys it when there are enough marks, else says what is missing.
export function marksButton(row, marks, { btn, esc }) {
  if (marks >= row.marks)
    return btn(
      `Unlock with ${row.marks} marks (you have ${marks})`,
      "ask-unlock-duelist",
      "",
      "start-run start-run-unlock",
    );
  return btn(
    `<span>${esc(row.description)}</span><br><span>Boss marks: ${marks} / ${row.marks}</span>`,
    "new",
    "disabled",
    "start-run start-run-unlock",
  );
}

export const MARK_ICON =
  '<svg class="mark-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.500-3-1.500-5q0-2 2.500-4"/></svg>';

// The window that asks before the marks are spent (mockup of 2026-12-31). relic: { name, text, art } or nothing.
export function unlockMarkup(
  { name, sprite, price, marks, relic },
  { btn, esc },
) {
  return `<div class="window-body unlock-duelist"><img class="unlock-portrait" src="assets/${esc(sprite)}" alt=""><h3>${esc(name)}</h3><p>Every boss you beat gives you a mark, kept even when you lose the run.</p><div class="unlock-row unlock-price"><span class="unlock-marks">${`<i>${MARK_ICON}</i>`.repeat(price)}</span><span><b>${price} marks of ${marks}</b><small>Left after unlocking: ${marks - price}</small></span></div>${relic ? `<div class="unlock-row"><img src="${esc(relic.art)}" alt=""><span><b>${esc(relic.name)}</b><small>${esc(relic.text)}</small></span></div>` : ""}</div><footer class="window-actions">${btn("Cancel", "close")}${btn(`Unlock with ${price} marks`, "unlock-duelist", "", "primary")}</footer>`;
}
