// Boss marks on the duelist screen: the button of a locked duelist that marks can unlock (game/progression/boss_marks.py
// keeps the count and does the spending).

// The Start button of a locked duelist with a price: buys it when there are enough marks, else says what is missing.
export function marksButton(row, marks, { btn, esc }) {
  if (marks >= row.marks)
    return btn(
      `Unlock with ${row.marks} marks (you have ${marks})`,
      "unlock-duelist",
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
