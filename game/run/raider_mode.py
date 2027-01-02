"""Raider mode (Francesco's idea, 2027-01-02): a solo run of its own, chosen in the New run window and saved as run['raid'].

The duelist starts with a full deck and no relics, coins, shop or packs. Every win steals a card from the beaten
opponent's deck: a wheel decides the rarity, then the player takes one of CHOICES cards. Every duel starts at START_LP.
The third defeat ends the run; before it, the same duel is played again. A Raider run earns no unlocks or achievements
(mod_modes.setting reads SETTINGS), so it never changes the profile a normal run builds on.

campaign_expansion.finish_duel hands a Raider duel's result to finish(); mobile_backend.py starts runs with new_run() and
sends the player's pick to steal(). android/web/src/modes/raider-mode.js draws the wheel and the cards.

run['raid'] = {losses, stolen: [{card, rarity, opponent}], loot: {opponent: [cards of each rarity]},
               steal: None or {opponent, brilliant, weights, rolled, rarity, choices, rarities}}
"""

import random
import time

from game_types import Rng, Run

# The wheel: chance in percent of each rarity of RARITIES, lowest first. A brilliant win spins the second one.
RARITIES = ("common", "rare", "super", "ultra")
WHEEL = (55, 28, 12, 5)
BRILLIANT_WHEEL = (35, 35, 20, 10)
# A win is brilliant with at least this many LP left; beating a boss always is.
BRILLIANT_LP = 6000
CHOICES = 3
MAX_LOSSES = 3
START_LP = 8000
DECK_MINIMUM = 40
MAX_COPIES = 3
# The deck a duelist starts with is the one it plays as an opponent in this round (Tier 1).
STARTING_ROUND = 1
# A card counts at its highest printing in the game's packs; every printing not named here is an Ultra Rare or better.
PRINTINGS = {"Common": 0, "Rare": 1, "Super Rare": 2}
# What mod_modes.setting answers for a Raider run.
SETTINGS = dict(
    heal=0,
    boss_heal=0,
    coin_bonus=0,
    curses=0,
    skip_shadow=False,
    unlocks=False,
    endless=False,
)
_printings: dict = {}  # cache of card_rarity: {card id: index in RARITIES}


def active(run: Run) -> bool:
    """True for a Raider run; safe to call with no run."""
    return bool(run) and "raid" in run


def can_play(character: int) -> bool:
    """Copycat and the Dueling Engine play decks they cannot edit, so a stolen card would be no use to them."""
    import content

    duelist = content.CHARACTERS[character]
    return not (duelist.get("copycat") or duelist.get("engine_deck"))


def card_rarity(cid: int) -> int:
    """The card's place in RARITIES."""
    if not _printings:
        import content

        for pack in content.PACKS:
            for card, names in (pack.get("rarities") or {}).items():
                best = max(PRINTINGS.get(n, len(RARITIES) - 1) for n in names or [""])
                _printings[int(card)] = max(best, _printings.get(int(card), 0))
    return _printings.get(cid, 0)


def _lootable(cards):
    """The different cards of a deck that can be stolen (a mod's or a relic's own cards cannot)."""
    import custom_cards

    return [cid for cid in dict.fromkeys(cards) if cid not in custom_cards.IDS]


def _opponent_cards(g, run: Run, opponent: int):
    """The deck this opponent plays in the run's next duel, Extra Deck included."""
    import content

    rd = content.deck_round(run)
    main = g.opponent_deck(
        rd,
        random.Random(0),  # the order does not matter here
        opponent,
        run.get("tutorial_variants", {}).get(str(opponent), 0),
    )
    return main + ([] if rd == 0 else content.opponent_record(rd, opponent)["extra"])


def draw_routes(g, run: Run, rng: Rng = random) -> None:
    """The next duel's opponents: shown openly, with what their decks hold, and without shop rewards."""
    g.routes(run, rng)
    run["route_rewards"] = {}
    run["revealed_opponents"] = list(run["routes"])
    loot = run["raid"]["loot"] = {}
    for opponent in run["routes"]:
        rarities = [
            card_rarity(c) for c in _lootable(_opponent_cards(g, run, opponent))
        ]
        loot[str(opponent)] = [rarities.count(i) for i in range(len(RARITIES))]


def starting_deck(character: int, rng: Rng = random):
    """(duelist whose deck it is, card ids): the duelist's own Tier 1 deck, or a random rival's when it has none."""
    import content

    owners = content.eligible_opponents(STARTING_ROUND, 0)
    owner = (
        character
        if character in owners
        else rng.choice([i for i in owners if i in content.PLAYABLE_IDS])
    )
    record = content.opponent_record(STARTING_ROUND, owner)
    return owner, list(record["main"]) + list(record["extra"])


def new_run(g, character: int, rng: Rng = random):
    """A new Raider run as this duelist; ValueError if the duelist is locked or cannot play it."""
    import content
    import storage

    if (
        character not in content.PLAYABLE_IDS
        or character not in storage.profile()["unlocked"]
    ):
        raise ValueError("This duelist is locked.")
    if not can_play(character):
        raise ValueError("This duelist cannot play Raider mode.")
    content.reload_tuning()
    owner, deck = starting_deck(character, rng)
    run = dict(
        version=3,
        campaign_rules=4,
        boss_rules=3,
        reward_rules=5,
        character=character,
        variant=0,
        variant_name="Standard",
        challenge_level=0,
        started_at=time.time(),
        stage="draft",
        round=0,
        lp=START_LP,
        gold=0,
        pool=deck,
        selected=list(range(len(deck))),
        new_cards_from=len(deck),
        guaranteed=[],
        packs=[],
        pack_ids=[],
        artifacts=[],
        starting_relic="none",
        history=[],
        timeline=[],
        shop=[],
        shop_rerolls=0,
        purchased=0,
        duel=None,
        curses=[],
        boss_cursed=[],
        boss_curse=None,
        unlocks_earned=[],
        stats={"damage_taken": 0},
        raid=dict(losses=0, stolen=[], loot={}, steal=None, deck_owner=owner),
    )
    draw_routes(g, run, rng)
    return run


def make_steal(g, run: Run, boss: bool, rng: Rng = random):
    """Spins the wheel for the duel just won and draws the cards to choose from."""
    owned = [g.limit_identity(cid) for cid in run["pool"]]
    groups: list = [[] for _ in RARITIES]
    for cid in _lootable(run["duel"]["enemy_deck"]):
        if owned.count(g.limit_identity(cid)) < MAX_COPIES:
            groups[card_rarity(cid)].append(cid)
    if not any(groups):
        return None
    brilliant = boss or run["lp"] >= BRILLIANT_LP
    weights = BRILLIANT_WHEEL if brilliant else WHEEL
    rolled = rng.choices(range(len(RARITIES)), weights=weights)[0]
    # A rarity the deck lacks goes down to the next lower one, and up only when there is nothing below. The same order
    # fills the choice when the rarity has fewer than CHOICES cards.
    order = [*range(rolled, -1, -1), *range(rolled + 1, len(RARITIES))]
    choices: list = []
    for index in order:
        group = groups[index]
        choices += rng.sample(group, min(CHOICES - len(choices), len(group)))
    return dict(
        opponent=run["opponent"],
        brilliant=brilliant,
        weights=list(weights),
        rolled=rolled,
        rarity=next(index for index in order if groups[index]),
        choices=choices,
        rarities=[card_rarity(cid) for cid in choices],
    )


def steal(g, run: Run, index) -> int:
    """Takes card `index` of the open choice: it joins the cards and, with fewer than three copies in it, the deck."""
    offer = run["raid"]["steal"] if active(run) else None
    if not offer:
        raise ValueError("There is no card to steal.")
    if type(index) is not int or not 0 <= index < len(offer["choices"]):
        raise ValueError("Choose one of the offered cards.")
    cid = offer["choices"][index]
    copies = sum(
        g.limit_identity(run["pool"][i]) == g.limit_identity(cid)
        for i in run["selected"]
    )
    run["new_cards_from"] = len(run["pool"])
    run["pool"].append(cid)
    if copies < MAX_COPIES:
        run["selected"].append(len(run["pool"]) - 1)
    run["raid"]["stolen"].append(
        dict(card=cid, rarity=card_rarity(cid), opponent=offer["opponent"])
    )
    run["raid"]["steal"] = None
    return cid


STAT_OF_EVENT = {
    "summon": "monsters_summoned",
    "activate": "cards_activated",
    "attack": "attacks_declared",
    "damage": "damage_dealt",
    "damage_taken": "damage_taken",
}


def _count_stats(run: Run, events, beat_boss: bool) -> None:
    """The run card's numbers, as finish_duel counts them for other runs."""
    stats = run["stats"]
    if beat_boss:
        stats["bosses_defeated"] = stats.get("bosses_defeated", 0) + 1
    for event in events:
        key = STAT_OF_EVENT.get(event.get("kind"))
        if key:
            amount = event.get("amount", 0) if key.startswith("damage") else 1
            stats[key] = stats.get(key, 0) + amount


def finish(g, run: Run, result, rng: Rng = random) -> None:
    """Applies a duel's result: a win goes on to the steal (the last one ends the run), a defeat is counted."""
    import loss_reason
    import run_timeline

    raid = run["raid"]
    events = result.get("events", [])
    won = result["winner"] == 0
    boss = run_timeline.is_boss(run)
    left = run["lp"] = max(0, int(result["lp"]))
    run["timeline"].append(
        dict(
            duel=run["round"] + 1,
            loop=1,
            opponent=run["opponent"],
            won=won,
            lp_before_healing=left,
            lp_after_healing=left,
            curses=[],
            coins=0,
            turns=next(
                (e.get("turns", 0) for e in events if e.get("kind") == "duel_metrics"),
                0,
            ),
        )
    )
    run["history"].append(result)
    run["new_cards_from"] = len(run["pool"])
    _count_stats(run, events, won and boss)
    if won:
        run["defeated_opponents"] = sorted(
            {*run.get("defeated_opponents", []), run["opponent"]}
        )
        raid["steal"] = make_steal(g, run, boss, rng)
        run["round"] += 1
        run["stage"] = "draft"
        if run["round"] >= run_timeline.length(run):
            raid["steal"] = None
            run["stage"] = "complete"
    else:
        raid["losses"] += 1
        run["stage"] = "gameover" if raid["losses"] >= MAX_LOSSES else "draft"
        if run["stage"] == "gameover":
            run["loss"] = loss_reason.describe(result, g.BY_ID)
    if run["stage"] == "draft":
        run["lp"] = START_LP
        if won:
            draw_routes(g, run, rng)
    else:
        run["finished_at"] = time.time()
    g.save(run)
