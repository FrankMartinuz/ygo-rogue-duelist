"""How many opponents an ordinary duel's screen offers: 2 to 5, most often 3 (user, 2026-12-31). campaign_expansion.routes
draws it once per screen, and the run saves the opponents drawn, so reloading never changes it.

A boss duel keeps its one boss and Tag always offers MOST (tag_campaign.routes). A mod's own "count" goes over the draw,
and a mod that names, adds or removes this duel's opponents keeps MOST, so none it names is left out.
"""

from game_types import Rng, Run

# Opponents offered: weight.
WEIGHTS = {2: 10, 3: 55, 4: 25, 5: 10}
MOST = max(WEIGHTS)


def modded(run: Run, boss=False) -> bool:
    """Whether a mod names, adds or removes this duel's opponents."""
    import content
    import mod_hooks

    listed = list(content.GAME_DECKS)
    return mod_hooks.route_override(run, list(listed), boss) != listed


def draw(run: Run, rng: Rng, boss=False) -> int:
    if boss:
        return 1
    if modded(run, boss):
        return MOST
    return rng.choices(list(WEIGHTS), weights=list(WEIGHTS.values()))[0]
