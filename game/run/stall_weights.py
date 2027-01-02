"""Stall opponents appear less often: 0.3 times as likely as any other (user, 2026-12-28; 0.5 since 2026-12-15).
data/stall-opponents.json names each stall deck: the opponent and the tiers whose deck stalls. Every draw of opponents
goes through here: the opponent screen (campaign_expansion.routes), the next boss (boss_preview.ensure_opponent) and
Tag's fill-ups (tag_campaign). A draw where every choice has the normal weight uses rng.sample / rng.choice directly.

data/rarer-opponents.json names opponents that are half as likely in every tier (user, 2026-12-30), because one player's
decks make up so much of the pool. A stall deck among them gets both weights.

Tier 1 stall decks never play duel 2 (user, 2026-12-27: "just make it so that T1 stall decks can't appear on duel 2 at
all (but they can from duel 3 onwards)"): early_choices() drops them from that duel's draw.
"""

import json

import game_path
from game_types import Rng, Run

_DATA = json.loads((game_path.DATA / "stall-opponents.json").read_text(encoding="utf8"))
WEIGHT = float(_DATA.get("weight", 0.3))
_RARER = json.loads(
    (game_path.DATA / "rarer-opponents.json").read_text(encoding="utf8")
)
RARER_WEIGHT = float(_RARER["weight"])
RARER = {int(row["opponent"]) for row in _RARER["opponents"]}
NORMAL_WEIGHT = 1.0
SECOND_DUEL_ROUND = (
    1  # run["round"] counts from 0: round 0 is the opener, round 1 the second duel
)
FIRST_DECK_TIER = 1
STALL = {
    (int(row["opponent"]), int(tier)) for row in _DATA["decks"] for tier in row["tiers"]
}


def tier(run: Run):
    """The deck tier this run's duel plays: 0 for the tutorial opener, 1-3 by round, 4 in later loops."""
    import content

    rd = content.deck_round(run)
    if run.get("loop"):
        return 4
    return 0 if rd == 0 else min(3, rd // 3 + 1)


def early_choices(run: Run, choices):
    """The opponents this duel may draw: without the Tier 1 stall decks on duel 2, unless only stall decks are left."""
    choices = list(choices)
    if run.get("loop") or run.get("round") != SECOND_DUEL_ROUND:
        return choices
    if tier(run) != FIRST_DECK_TIER:
        return choices
    kept = [c for c in choices if (c, FIRST_DECK_TIER) not in STALL]
    return kept or choices


def weight(opponent, deck_tier):
    stall = WEIGHT if (opponent, deck_tier) in STALL else NORMAL_WEIGHT
    return stall * (RARER_WEIGHT if opponent in RARER else NORMAL_WEIGHT)


def _weights(choices, deck_tier, rivals):
    """Each choice's weight; a duelist's own rivals count synchro_duelists.RIVAL_WEIGHT times as much."""
    from synchro_duelists import RIVAL_WEIGHT

    return [
        weight(c, deck_tier) * (RIVAL_WEIGHT if c in rivals else 1) for c in choices
    ]


def sample(rng: Rng, choices, k, deck_tier, rivals=()):
    """k different opponents from choices, each as likely to be drawn as its weight (rivals: the duelist's own)."""
    choices = list(choices)
    k = min(k, len(choices))
    if all(w == NORMAL_WEIGHT for w in _weights(choices, deck_tier, rivals)):
        return rng.sample(choices, k)
    pool, out = choices[:], []
    while len(out) < k:
        weights = _weights(pool, deck_tier, rivals)
        r = rng.random() * sum(weights)
        for i, w in enumerate(weights):
            r -= w
            if r < 0 or i == len(pool) - 1:
                out.append(pool.pop(i))
                break
    return out


def choice(rng: Rng, choices, deck_tier, rivals=()):
    choices = list(choices)
    if not choices or all(
        w == NORMAL_WEIGHT for w in _weights(choices, deck_tier, rivals)
    ):
        return rng.choice(choices)
    return sample(rng, choices, 1, deck_tier, rivals)[0]
