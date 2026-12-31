// The online lobbies as the mockups of 2026-12-31 (src/multiplayer/lobby-view.js) and the Online page (title-menu.js).
import { describe, expect, it } from "vitest";
import {
  connectButtons,
  joinScreen,
  roomScreen,
} from "../../android/web/src/multiplayer/lobby-view.js";
import { onlinePageMarkup } from "../../android/web/src/ui/title-menu.js";

describe("online lobbies", () => {
  it("offers Quick Match, Host and Join, all off while a room is being made", () => {
    const actions = { quick: "quick", host: "host-pick", join: "join" };
    const html = connectButtons("data-tag", actions, {
      off: true,
      host: "Creating…",
    });
    expect([...html.matchAll(/data-tag="([^"]+)"/g)].map((m) => m[1])).toEqual([
      "quick",
      "host-pick",
      "join",
    ]);
    expect(html.match(/disabled/g)).toHaveLength(3);
    expect(html).toContain("Creating…");
  });
  it("keeps the code field inside the screen code-field.js looks for", () => {
    expect(
      joinScreen({ duelist: "", code: "CODE", buttons: "", rooms: "ROOMS" }),
    ).toMatch(/^<section class="tag-join-screen[\s\S]*CODE[\s\S]*ROOMS/);
  });
  it("shows the player count and leaves out an empty status", () => {
    const html = roomScreen({ code: "X", count: [1, 2], players: "" });
    expect(html).toContain("1 / 2 players");
    expect(html).not.toContain('role="status"');
  });
});

describe("the Online page", () => {
  const menu = [
    ["Tag Duels", 1, "spell", "", "tag"],
    ["Main Menu", 2, "trap", "", "main-menu"],
  ];
  it("has a button for every row, and leaves out duelists it does not know", () => {
    const html = onlinePageMarkup(menu, {
      text: (label) => label,
      characters: [{ name: "Yami Yugi", sprite: "y.png" }],
    });
    expect(
      [...html.matchAll(/data-menu="(\d)"/g)].map((m) => m[1]).sort(),
    ).toEqual(["0", "1"]);
    expect(html).toContain("assets/y.png");
    expect(html).not.toContain("undefined");
  });
});
