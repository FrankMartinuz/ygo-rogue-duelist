// The How to Play page (Settings › About and Tutorial › How to Play; user, 2026-12-25: "generally update the entire
// tutorial page"): topics on the left, the topic's short texts with a picture beside each one, and a button that opens
// what the topic is about. The texts and pictures come from assets/data/tutorial.json; mobile.js draws the page.
//
// A topic: {title, play: [names of PLAY], video: link, sections: [{title, text, image, images}]}. A section without a
// picture is text alone.

import { SETTINGS_ICONS, deskTile } from "../ui/settings-desk.js";

// What a topic can start: the button's text, its data-do action, and whether it is open to the player yet.
const PLAY = {
  lesson: { label: "Play the Tutorial Duel", action: "lesson-start" },
  run: { label: "Start a run", action: "characters" },
  tag: { label: "Open Tag Duels", action: "tag" },
  draft: { label: "Open Draft Duels", action: "draft-pvp" },
  collector: { label: "Open Ultimate Collector", action: "collector" },
  sandbox: { label: "Open Free Duels", action: "sandbox", needs: "sandbox" },
  cpu: { label: "Watch a CPU duel", action: "cpu" },
  collection: { label: "Open Collection", action: "collection" },
  cosmetics: { label: "Open Cosmetics", action: "cosmetics" },
};

// The buttons under a topic's title. The first is the main one; a mode the player has not unlocked is left out.
function playButtons(page, { btn, unlocked, cls = "tutorial-play" }) {
  const names = (page.play || []).filter(
    (name) =>
      PLAY[name] && (!PLAY[name].needs || unlocked.has(PLAY[name].needs)),
  );
  return names
    .map((name, i) =>
      btn(
        PLAY[name].label,
        PLAY[name].action,
        "",
        i ? cls : `${cls} main-action`,
      ),
    )
    .join("");
}

const videoLink = (page, esc) =>
  page.video
    ? `<a class="tutorial-video" href="${esc(page.video)}" target="_blank" rel="noopener noreferrer">${SETTINGS_ICONS.replays}<span>Watch the Yu-Gi-Oh! beginner video</span></a>`
    : "";

// One picture; a tap enlarges it.
const shot = (src, title, esc) =>
  `<button class="tutorial-shot" data-do="tutorial-image" data-src="${esc(src)}" data-label="${esc(title)}" aria-label="Enlarge screenshot: ${esc(title)}"><img loading="lazy" decoding="async" src="assets/${esc(src)}" alt="${esc(title)} — example game screen"></button>`;

// The tile of a section, by its (English) title; a new section gets the book.
const TILES = {
  "The Tutorial Duel": ["lesson"],
  "How to win": ["win", "gold"],
  "Your turn": ["shared", "green"],
  "Play a card": ["cards"],
  "Read a card": ["read"],
  "The Chain button": ["chain", "purple"],
  "Options and Log": ["notes"],
  "Keyboard and controller": ["hotkeys"],
  "Choose a duelist": ["people"],
  "Choose how hard it is": ["effects", "gold"],
  "Open your packs": ["zip", "purple"],
  "Build your deck": ["cards"],
  "Choose your next opponent": ["duel"],
  "Your LP carry over": ["credits", "green"],
  "Bosses and curses": ["effects", "red"],
  "Endless Mode": ["shared", "purple"],
  "Earn coins": ["win", "gold"],
  "Card rewards": ["cards"],
  "Buy cards, packs and relics": ["shop", "green"],
  "Reroll the shop": ["shared"],
  Relics: ["relic"],
  "Shadow relics": ["relic", "purple"],
  "Fused relics": ["relic", "gold"],
  "Find other players": ["people", "green"],
  "Tag Duels: play a run together": ["people"],
  "Draft Duels: build and battle": ["duel", "gold"],
  "Ultimate Collector: risk your collection": ["win", "purple"],
  "Free Duels": ["duel"],
  "Watch CPU duel": ["read"],
  Mods: ["advanced", "purple"],
  "Watch your duels again": ["replays"],
  "My decks": ["cards"],
  Achievements: ["win", "gold"],
  "Back up your progress": ["cloud"],
  "Play on two devices": ["link"],
  "Make the game run faster": ["effects", "green"],
  "Report a problem in a duel": ["notes", "red"],
  "Get help": ["help"],
};
const tile = (title) => deskTile(...(TILES[title] || ["topics"]));

function section(part, esc) {
  const pictures = (part.images || [part.image]).filter(Boolean);
  return `<section class="tutorial-section">${tile(part.title)}<div class="tutorial-words"><h3>${esc(part.title)}</h3><p>${esc(part.text)}</p></div>${pictures.length ? `<figure>${pictures.map((src) => shot(src, part.title, esc)).join("")}</figure>` : ""}</section>`;
}

// The page's body. index: the topic on show; tools: {btn, esc} of mobile.js, unlocked, a Set of the modes open so far, and
// open: whether a topic is on show on a phone (else its list of topics; wide screens show both).
export function howToPlayMarkup(
  pages,
  index,
  { btn, esc, unlocked, open = false },
) {
  const page = pages[index] || pages[0];
  const topics = pages
    .map((topic, i) =>
      btn(
        `<span class="tutorial-number">${i + 1}</span><span>${esc(topic.title)}</span>${SETTINGS_ICONS.next}`,
        "tutorial-page",
        `data-index="${i}" aria-current="${i === index ? "page" : "false"}"`,
        i === index ? "primary" : "",
      ),
    )
    .join("");
  const start = playButtons(page, { btn, unlocked }) + videoLink(page, esc);
  const step = (label, to, cls) =>
    pages[to]
      ? btn(
          `${SETTINGS_ICONS[label === "Next" ? "next" : "back"]}<small>${label}</small><span>${esc(pages[to].title)}</span>`,
          "tutorial-page",
          `data-index="${to}"`,
          cls,
        )
      : "<span></span>";
  return `<div class="tutorial-layout${open ? " topic-open" : ""}"><nav aria-label="Tutorial categories"><div class="tutorial-start">${playButtons(pages[0], { btn, unlocked, cls: "tutorial-first" })}${videoLink(pages[0], esc)}</div><h3>Topics</h3>${topics}</nav><article class="panel"><h2>${esc(page.title)}</h2>${start ? `<div class="tutorial-start">${start}</div>` : ""}${(page.sections || []).map((part) => section(part, esc)).join("")}</article><div class="tutorial-steps">${step("Previous", index - 1, "tutorial-previous")}${step("Next", index + 1, "tutorial-next")}</div></div><footer class="settings-footer">${btn("Back", "tutorial-back")}</footer>`;
}
