// The Settings screen's parts (src/ui/settings-desk.js): the sections, the rows and which of them share a box.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  SETTINGS_ICONS,
  deskFold,
  deskRow,
  settingsNav,
} from "../../android/web/src/ui/settings-desk.js";

const client = readFileSync("android/web/mobile.js", "utf8");
const desk = readFileSync("android/web/src/ui/settings-desk.js", "utf8");

describe("Settings", () => {
  it("marks the open section and gives each an icon and both names", () => {
    const html = settingsNav(
      [
        ["sound", "Sound"],
        ["hotkeys", "Hotkeys", "Keys"],
      ],
      "hotkeys",
    );
    expect(html.match(/<svg/g)).toHaveLength(2);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html).toContain('<span class="tab-short">Keys</span>');
    expect(html).toContain('<span class="tab-short">Sound</span>');
  });
  it("draws a row that opens something and one that unfolds", () => {
    expect(
      deskRow({ icon: "link", title: "Link Devices", action: "x" }),
    ).toContain('data-do="x"');
    expect(deskFold({ icon: "help", title: "Why?" }, "<p>So.</p>")).toMatch(
      /<details[^>]*><summary[\s\S]*Why\?[\s\S]*<p>So\.<\/p>/,
    );
  });
  it("only uses icons that exist", () => {
    for (const [, icon] of client.matchAll(
      /desk(?:Row|Fold)\(\s*\{\s*icon: "(\w+)"/g,
    ))
      expect(SETTINGS_ICONS, icon).toHaveProperty(icon);
  });
  it("groups controls the client still draws", () => {
    const groups = desk.slice(desk.indexOf("const GROUPS"));
    const names = [...groups.matchAll(/"\[(data-[\w-]+)\]"/g)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(20);
    for (const name of names) expect(client, name).toContain(name);
  });
});
