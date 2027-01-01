// The duel's fixed buttons and card panel (android/web/src/duel/duel-panel.js).
import { describe, expect, it, vi } from "vitest";
import {
  handCountMarkup,
  panelExtras,
  phasePlace,
  phaseStripsMarkup,
  turnButtonsMarkup,
} from "../../android/web/src/duel/duel-panel.js";

vi.stubGlobal("document", { documentElement: { style: {} } });

describe("Battle and End turn buttons", () => {
  const phases = (...open) =>
    turnButtonsMarkup((phase) => open.includes(phase));

  it("lead to the Battle Phase and the End Phase", () => {
    const markup = phases(8, 256, 512);
    expect(markup).toContain('data-phase="8" >Battle');
    expect(markup).toContain('data-phase="512" >End turn');
  });
  it("offer Main Phase 2 once in the Battle Phase", () => {
    expect(phases(256, 512)).toContain('data-phase="256" >Main Phase 2');
  });
  it("are greyed when it is not the player's move", () => {
    expect(phases().match(/disabled/g)).toHaveLength(2);
  });
});

describe("phase strips", () => {
  const strips = (place) =>
    phaseStripsMarkup(
      [
        [4, "MP1", "Main Phase 1"],
        [8, "BP", "Battle Phase"],
      ],
      (phase) => phase === 4,
      () => true,
      place,
    ).match(/class="phases[^"]*"/g);
  it("stand where the setting says, at the right without one", () => {
    expect(strips(phasePlace({}))).toEqual(['class="phases"']);
    expect(strips("center")).toEqual(['class="phases center-phases"']);
    expect(strips("both")).toHaveLength(2);
    expect(phasePlace({ phasePlace: "elsewhere" })).toBe("side");
  });
});

describe("card panel", () => {
  it("shows ATK and DEF only for a monster, and always a way to the whole card", () => {
    expect(panelExtras(5, "300", "200")).toMatch(/300.*200.*data-inspect="5"/);
    expect(panelExtras(6, null)).not.toContain("panel-stats");
    expect(panelExtras(6, null)).toContain('data-inspect="6"');
  });
  it("counts a hand", () => {
    expect(handCountMarkup(4)).toContain("<b>4</b>");
  });
});
