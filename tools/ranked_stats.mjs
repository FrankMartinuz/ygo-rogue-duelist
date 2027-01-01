// Prints the totals of ranked play (Draft Duels from Quick Match): duels in the last 24 hours, the highest believable
// rating, the average one and every character's wins. The server keeps sums only, never who played (multiplayer/cloudflare/ranked-stats.mjs).
//   runtime/ai/node.exe tools/ranked_stats.mjs
// The maintainer's token is read from multiplayer/cloudflare/.admin-token (not in git).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = async (file) =>
  (await readFile(path.join(ROOT, file), "utf8")).replace(/^\uFEFF/, "");

async function fetchReport() {
  const { signalingUrl } = JSON.parse(
    await read("android/web/public/multiplayer-config.json"),
  );
  const token = (await read("multiplayer/cloudflare/.admin-token")).trim();
  const answer = await fetch(`${signalingUrl}/v3/admin`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ranked: true }),
  });
  const report = await answer.json();
  if (!answer.ok) throw Error(report.error || `HTTP ${answer.status}`);
  return report;
}

const percent = ({ won, lost }) =>
  won + lost ? `${Math.round((100 * won) / (won + lost))}%` : "-";

function print(report, names) {
  const { rating } = report;
  console.log(`Ranked play since ${new Date(report.since).toLocaleString()}`);
  console.log(`Duels in the last 24 hours: ${report.last24h}`);
  console.log(
    `Since the start: ${report.duels} duels, ${report.draws} draws, ${report.sets} matches`,
  );
  console.log(`Highest rating: ${rating.highest ?? "none yet"}`);
  console.log(
    `Average rating: ${rating.average ?? "none yet"} (last ${rating.duels} duels)`,
  );
  if (rating.ignored.length)
    console.log(`Left out as not believable: ${rating.ignored.join(", ")}`);
  console.table(
    Object.entries(report.characters)
      .sort(([, a], [, b]) => b.duels.won - a.duels.won)
      .map(([id, { duels, sets }]) => ({
        character: names[id]?.name || `#${id}`,
        "duels won": duels.won,
        "duels lost": duels.lost,
        "win rate": percent(duels),
        "matches won": sets.won,
        "matches lost": sets.lost,
      })),
  );
}

print(
  await fetchReport(),
  JSON.parse(await read("android/web/public/content.json")).characters,
);
