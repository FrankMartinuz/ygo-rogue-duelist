// The duel is saved when the page is hidden or closed (src/duel/hidden-save.js).
import { describe, expect, it, vi } from "vitest";
import { saveDuelWhenHidden } from "../../android/web/src/duel/hidden-save.js";

function page(active = true) {
  const doc = Object.assign(new EventTarget(), { hidden: false }),
    win = new EventTarget();
  let finish;
  const save = vi.fn(() => new Promise((resolve) => (finish = resolve)));
  const stop = saveDuelWhenHidden({ active: () => active, save, doc, win });
  return {
    save,
    stop,
    hide(hidden = true) {
      doc.hidden = hidden;
      doc.dispatchEvent(new Event("visibilitychange"));
    },
    close: () => win.dispatchEvent(new Event("pagehide")),
    async finish() {
      finish();
      await new Promise((resolve) => setTimeout(resolve));
    },
  };
}

describe("saving the duel when the page is hidden", () => {
  it("saves on hiding, not on coming back", async () => {
    const p = page();
    p.hide();
    expect(p.save).toHaveBeenCalledTimes(1);
    await p.finish();
    p.hide(false);
    expect(p.save).toHaveBeenCalledTimes(1);
  });

  it("writes once when hiding and closing come together, and again the next time", async () => {
    const p = page();
    p.hide();
    p.close();
    expect(p.save).toHaveBeenCalledTimes(1);
    await p.finish();
    p.close();
    expect(p.save).toHaveBeenCalledTimes(2);
  });

  it("does nothing outside a saved duel or once stopped", () => {
    const idle = page(false);
    idle.hide();
    expect(idle.save).not.toHaveBeenCalled();
    const p = page();
    p.stop();
    p.hide();
    p.close();
    expect(p.save).not.toHaveBeenCalled();
  });
});
