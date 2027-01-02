// The rows of the run's road (run.road, game/run/route_map.py) as route-lanes.js draws them: each with its stops, what they
// are known to hold, the roads that lead to them and the events on the way.
import { rewardIcon } from "../rewards/reward-icons.js";
import { isBossRound } from "./run-shape.js";
import { nextBoss } from "./run-progress.js";
import { t } from "../core/i18n.js";

// Null when the run has no road: a mod or a run timeline sets its duels, or it is a Tag run.
export function roadModel(content, run) {
  const road = run?.road,
    here = run?.round || 0;
  if (
    !road ||
    road.loop !== (run.loop || 0) ||
    !road.rows?.[here]?.nodes ||
    run.encore_active
  )
    return null;
  // Raider runs (raider_mode.py) have no shops, so a stop ahead holds no pack or boost.
  const raid = !!run.raid;
  const beaten = new Set(run.defeated_opponents || []),
    boss = nextBoss(run),
    packName = (id) => content.packs.find((pack) => pack.id === id)?.name || "";
  const rows = road.rows.map((row, index) => {
    const isBoss = isBossRound(run, index),
      nodes = row.nodes || [],
      title = t("Duel") + " " + (index + 1) + (isBoss ? " · Boss" : "");
    const stops = Array.from({ length: row.width }, (_, i) => {
      const node = nodes[i];
      if (isBoss && boss?.duel === index + 1) {
        const character = content.characters[boss.opponent];
        return {
          id: boss.opponent,
          portrait: `assets/${character.sprite}`,
          note: `${title} · ${character.name}`,
        };
      }
      if (!node?.key || raid || index < here)
        return { id: node?.opponent, note: title };
      return {
        id: node.opponent,
        icon: rewardIcon(node.key),
        note: [title, t(node.label), t(packName(node.pack))]
          .filter(Boolean)
          .join(" · "),
      };
    });
    return {
      boss: isBoss,
      shop: !raid,
      stops,
      links: row.links,
      event: row.event,
      taken: nodes.findIndex((node) => beaten.has(node.opponent)),
    };
  });
  return {
    rows,
    here,
    key: `${run.started_at}:${run.loop || 0}:${here}`,
  };
}
