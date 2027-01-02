// The app's own icon, the only files anyone can read: a phone fetches it without the cookie when the site is put on the
// Home screen. Nothing in it comes from the game's artwork (tools/pwa/icon.svg).
export const ICONS = [
  "/icon-180.png",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
];
// What an open site passes through gate.mjs like its videos: Safari needs the byte ranges it answers. The music only,
// since the game fetches every other sound whole at the start and plays it from memory (startup-assets.js): about 270
// requests a visit that would otherwise count toward the daily limit.
export const AUDIO = ["/assets/music/*"];
