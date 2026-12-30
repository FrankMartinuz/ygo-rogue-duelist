// Pack pictures that stay readable at thumbnail size: one wrapper shape for every pack, with its own colour and abstract
// emblem, its name in large type and its card count. Used by the duelist select, route and shop screens (mobile.js).
// Returns an SVG data address, so it goes wherever an <img> takes a src.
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
          `<tspan x="24" y="${(top + index * lineHeight).toFixed(1)}">${escapeXml(line)}</tspan>`,
      )
      .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}"><defs><linearGradient id="g" x2=".5" y2="1"><stop stop-color="hsl(${hue} 52% 46%)"/><stop offset="1" stop-color="hsl(${hue} 58% 17%)"/></linearGradient></defs><rect width="${WIDTH}" height="${HEIGHT}" rx="14" fill="url(#g)"/><path d="M0 26H${WIDTH}M0 454H${WIDTH}" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-dasharray="6 6"/><g transform="translate(150 118) scale(1.45)" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-width="4" stroke-linejoin="round">${emblem}</g><text fill="#fff" font-family="system-ui,-apple-system,'Segoe UI',Roboto,sans-serif" font-size="${fontSize}" font-weight="800">${text}</text>${size ? `<text x="24" y="436" fill="#fff" fill-opacity=".85" font-family="system-ui,-apple-system,sans-serif" font-size="32" font-weight="600">${Number(size)}</text>` : ""}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
