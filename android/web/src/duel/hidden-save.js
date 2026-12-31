// Saves the duel when the page is hidden or closed. Within a phase the answers are only kept in memory (state-update.js
// phaseCheckpoint), so without this an app that iOS closes in the background loses the moves since the last phase.
// Imported by mobile.js; tested by tests/js/hidden_save.test.mjs.
// `active()`: whether a duel that belongs to the save is on screen. `save()`: writes it, as a promise. One write at a time:
// hiding and closing often fire together. Returns a function that removes the listeners.
export function saveDuelWhenHidden({
  active,
  save,
  doc = document,
  win = window,
}) {
  let saving = false;
  const run = async () => {
    if (saving || !active()) return;
    saving = true;
    try {
      await save();
    } finally {
      saving = false;
    }
  };
  const hidden = () => {
    if (doc.hidden) void run();
  };
  const closing = () => void run();
  doc.addEventListener("visibilitychange", hidden);
  win.addEventListener("pagehide", closing);
  return () => {
    doc.removeEventListener("visibilitychange", hidden);
    win.removeEventListener("pagehide", closing);
  };
}
