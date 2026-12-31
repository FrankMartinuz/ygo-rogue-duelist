// Pack pictures that stay readable at thumbnail size: one wrapper shape for every pack, with its own colour and abstract
// emblem, its name in large type in the player's language and its card count. Flat colours only (docs/STYLE_GUIDE.md).
// Used by every screen that shows a pack, through packPicture. Returns an address for an <img> src.
import { t } from "../core/i18n.js";

const WIDTH = 300;
const HEIGHT = 480;
const MAX_LINES = 4;
const LINE_LENGTH = 11;
const NAME_BOTTOM = 392;
const HUES = 12;

// Abstract emblems, drawn in a 100 x 100 box around 0,0.
const EMBLEMS = [
  '<path d="M0-46 40-23V23L0 46-40 23V-23Z"/><circle r="16"/>',
  '<path d="M0-48 14-14 48 0 14 14 0 48-14 14-48 0-14-14Z"/>',
  '<circle r="44"/><path d="M-44 0H44M0-44V44"/>',
  '<path d="M-42 34 0-42 42 34Z"/><path d="M-20 34 0-4 20 34"/>',
  '<path d="M-44-20Q0-52 44-20M-44 4Q0-28 44 4M-44 28Q0-4 44 28"/>',
  '<rect x="-32" y="-32" width="64" height="64" transform="rotate(45)"/><rect x="-15" y="-15" width="30" height="30"/>',
  '<path d="M26-38A46 46 0 1 0 26 38 36 36 0 1 1 26-38Z"/>',
  '<path d="M-36-40H36L-36 40H36Z"/>',
];

const escapeXml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

// A number that is always the same for the same pack id (FNV-1a).
function hashOf(id) {
  let hash = 2166136261;
  for (const char of String(id))
    hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return hash >>> 0;
}

// The name in at most MAX_LINES lines; what does not fit ends in an ellipsis.
export function nameLines(name) {
  const lines = [];
  for (const word of String(name).trim().split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= LINE_LENGTH)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  if (lines.length <= MAX_LINES) return lines;
  return [...lines.slice(0, MAX_LINES - 1), `${lines[MAX_LINES - 1]}…`];
}

// The <img> address of a pack's picture. size: how many different cards it can hold, left out when unknown.
export function packWrapper(id, name, size = 0) {
  const hash = hashOf(id),
    hue = ((hash >>> 16) % HUES) * (360 / HUES),
    emblem = EMBLEMS[(hash >>> 9) % EMBLEMS.length],
    lines = nameLines(name || id),
    longest = Math.max(...lines.map((line) => line.length)),
    fontSize = Math.min(46, Math.floor(430 / longest)),
    lineHeight = fontSize * 1.08,
    top = NAME_BOTTOM - (lines.length - 1) * lineHeight,
    text = lines
      .map(
        (line, index) =>
          `<tspan x="150" y="${(top + index * lineHeight).toFixed(1)}">${escapeXml(line)}</tspan>`,
      )
      .join("");
  const paper = `hsl(${hue} 70% 85%)`,
    band = `hsl(${hue} 55% 72%)`,
    ink = `hsl(${hue} 35% 17%)`,
    font = `font-family="system-ui,-apple-system,'Segoe UI',Roboto,sans-serif"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" rx="18" fill="${band}"/><path fill="${paper}" d="M0 28H${WIDTH}V452H0Z"/><g transform="translate(150 122) scale(1.45)" fill="${band}" stroke="${ink}" stroke-width="4" stroke-linejoin="round">${emblem}</g><g fill="${ink}" text-anchor="middle" ${font}><text font-size="${fontSize}" font-weight="700">${text}</text>${size ? `<text x="150" y="436" font-size="32" font-weight="600">${Number(size)}</text>` : ""}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// The approved mockups show the game's own pack pictures. True shows the drawn wrappers on every screen instead.
const DRAWN_PACKS = false;
// Its picture changed under the same name, so the version keeps an old copy out.
const VERSIONS = { "DRAFT-DARTZ": "?v=dartz-cover-20261020" };

let findPack = () => undefined,
  modPicture = () => undefined;
// mobile.js says how to find a pack by id and a mod's own picture by its path.
export function setPackSources(find, picture) {
  findPack = find;
  modPicture = picture;
}

// The picture of the pack with this id: a mod's own file when there is one, else the game's.
export function packPicture(id, drawn = DRAWN_PACKS) {
  for (const type of ["jpg", "png", "webp"]) {
    const own = modPicture(`assets/packs/${id}.${type}`);
    if (own) return own;
  }
  if (!drawn) return `assets/packs/${encodeURI(id)}.jpg${VERSIONS[id] || ""}`;
  const pack = findPack(id);
  return packWrapper(
    id,
    t(pack?.name),
    new Set([...(pack?.common || []), ...(pack?.rare || [])]).size,
  );
}
