// This edition's name, address, contact and repository, in one place: change them here only. tools/build_pwa.py and
// tools/publish_private.mjs read the same lines, so each value stays plain text in double quotes. An empty value leaves
// out the line or button that needs it; an open publication (hosting/README.md) asks for all of them first.
//   name, shortName   the game's name, and the one under the installed app's icon
//   site              https address of the open site
//   contact           where rights holders ask for a removal: an email address or a web page, not a personal one
//   repository        https://github.com/<owner>/<name>, for the source code and the players' reports
//   community         invitation link of a chat for players, shown on the title screen
export const EDITION = {
  name: "Yu-Gi-Oh: Rogue Duelist",
  shortName: "YGO Rogue",
  site: "",
  contact: "",
  repository: "",
  community: "",
};
// The game this one started from.
export const ORIGINAL = {
  author: "Thronior",
  repository: "https://github.com/Thronior/ygo-rogue-duelist",
};
// Filled in by build_pwa.py: whether this build is for the open site, and the commit it was made from.
export const BUILD = { open: false, commit: "" };
