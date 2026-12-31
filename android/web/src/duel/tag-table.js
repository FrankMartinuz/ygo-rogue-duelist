// Who sits where in a duel of two against two (a Tag room, a 2v2 room, a Tag Duel in Free Duels): both portraits of a
// team on its Life Points bar and the order of the next turns. mobile.js drawBoard writes the markup;
// styles/mobile/_75-tag-duel.scss places it.
const esc = (text) =>
  String(text ?? "").replace(
    /[&<>"']/g,
    (sign) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        sign
      ],
  );

// {teams: [[{name, sprite}, ...], ...], active: [seat, seat], turn: 0 | 1}, or null when each side has one duelist.
// The snapshot's names are already in the viewer's order: [your team, the other team].
export function tagTable(board, characters) {
  const tag = board?.freeTag || board?.tag;
  if (!tag || (tag.pvp && !tag.team)) return null;
  const list = Object.values(characters || {}),
    teams = [0, 1].map((team) =>
      [0, 1].map((seat) => {
        const name = tag.names?.[team]?.[seat];
        return (
          name && {
            name,
            sprite: list.find((entry) => entry.name === name)?.sprite || "",
          }
        );
      }),
    );
  if (!teams.flat().every(Boolean)) return null;
  return {
    teams,
    active: [0, 1].map((team) => (tag.activeSeats?.[team] ? 1 : 0)),
    turn: board.player === 1 ? 1 : 0,
  };
}
// The next four turns, the current one first: the teams alternate, and a team's duelists swap when its turn begins.
export function turnOrder({ active, turn }) {
  const other = 1 - turn;
  return [
    [turn, active[turn]],
    [other, 1 - active[other]],
    [turn, 1 - active[turn]],
    [other, active[other]],
  ];
}
const face = ({ sprite }) =>
  sprite ? `<img src="assets/${esc(sprite)}" alt="">` : "<i></i>";

// The duelist who waits, beside the one who acts; "" outside a Tag duel.
export function waitingPortrait(table, team) {
  if (!table) return "";
  const waiting = table.teams[team][1 - table.active[team]];
  return waiting.sprite
    ? `<img class="tag-waiting${team ? "" : " own"}" src="assets/${esc(waiting.sprite)}" alt="${esc(waiting.name)}">`
    : "";
}
export const waitingName = (table, team) =>
  table
    ? `<small class="tag-with">with ${esc(table.teams[team][1 - table.active[team]].name)}</small>`
    : "";
export function turnOrderMarkup(table) {
  if (!table) return "";
  return `<div class="tag-order"><h3>Turn order</h3><ol>${turnOrder(table)
    .map(([team, seat], turn) => {
      const duelist = table.teams[team][seat];
      return `<li class="${team ? "enemy" : "own"}${turn ? "" : " now"}"${turn ? "" : ' aria-current="step"'}>${face(duelist)}<span>${esc(duelist.name)}</span></li>`;
    })
    .join("")}</ol></div>`;
}
