"""Events at the crossroads (user, 2026-12-31): some screens before an ordinary duel offer an event in place of one
opponent. An event is a trade with its cost and reward in plain sight; whether it is taken or not, one of the other
opponents must still be fought, so a run always has the same duels before each boss. Nothing here touches the round, the
opponents or the duel count.

campaign_expansion.routes rolls the event (roll, settle) with the opponents, and it stays on the run:
  run['crossroads']      {"at": "loop:round", "kind", "seed", "curse" (contract), "result" (once accepted)}
  run['crossroads_log']  {"stretch": "loop:stretch" of the last event, "seen": [kinds met in this run]}
The seed is drawn with the event, so a coin toss comes out the same however often the run is reloaded.
mobile_backend calls options and accept; prepare_duel and finish_duel play the contract.
"""

import random
from collections import Counter

from game_types import Rng, Run

# How often a crossroads that can hold an event has one, and the opponents drawn it needs: 2 stay when it takes a lane.
CHANCE = 0.5
MIN_LANES = 3

PEDDLER_CARDS = 5  # cards named by the player
PEDDLER_TAKES = 2  # of those, drawn by lot
PEDDLER_RELIC_PRICE = 90
PACT_SHARE = 4  # a quarter of the current LP
PACT_COPIES = 3
WAGER_COST = 40
WAGER_PRIZE = 90
CONTRACT_PRIZE = 100
TRADE_SPREAD = 20  # how far a traded relic's price may be from the one given up
REST_COST = 50
REST_LP = 2000
RELIC_CHOICES = 3

COSTS = {"wager": WAGER_COST, "rest": REST_COST}
CONTRACT_LABEL = "Crossroads contract"


def _at(run: Run):
    return f"{run.get('loop', 0)}:{run['round']}"


def _stretch(run: Run):
    import run_timeline

    return f"{run.get('loop', 0)}:{run['round'] // run_timeline.BOSS_EVERY}"


def current(run: Run):
    """The event on the run's current opponent screen, or None."""
    event = run.get("crossroads")
    return event if isinstance(event, dict) and event.get("at") == _at(run) else None


# ---- What each event needs ----


def _builds_deck(run: Run):
    """False for decks the player does not build from the card pool."""
    from content import CHARACTERS, copies_deck, fixed_deck

    return not (
        fixed_deck(run)
        or copies_deck(run)
        or CHARACTERS[run["character"]].get("engine_deck")
    )


def _peddler_cards(run: Run):
    """Pool indices of the Main Deck cards the player may name; none when losing 2 could leave no legal deck."""
    import approved_relics as ar

    import campaign as g

    counts = Counter(
        g.limit_identity(cid) for cid in run["pool"] if not g.is_extra(cid)
    )
    samples = {g.limit_identity(cid): cid for cid in run["pool"]}
    usable = 0
    for key, count in counts.items():
        limit = ar.card_limit(run, samples[key])
        usable += count if limit is None else min(count, limit)
    if usable - PEDDLER_TAKES < ar.minimum(run):
        return []
    named = [i for i in run["selected"] if not g.is_extra(run["pool"][i])]
    return named if len(named) >= PEDDLER_CARDS else []


def _peddler_relics(run: Run):
    import choice_relics
    from content import ARTIFACTS

    return [
        key
        for key in choice_relics.relic_pool(run)
        if 0 < ARTIFACTS[key][1] <= PEDDLER_RELIC_PRICE
    ]


def _pact_cards(run: Run):
    """Pool indices, one for each deck card the run may still hold another copy of."""
    import approved_relics as ar
    import random_cards
    from choice_relics import ANCIENT_TREASURE

    import campaign as g

    owned = Counter(g.limit_identity(cid) for cid in run["pool"])
    picks = {}
    for i in run["selected"]:
        cid = run["pool"][i]
        limit = ar.card_limit(run, cid)
        most = PACT_COPIES if limit is None else min(PACT_COPIES, limit)
        if (
            cid != ANCIENT_TREASURE
            and not random_cards.is_random(cid)
            and owned[g.limit_identity(cid)] < most
        ):
            picks.setdefault(g.limit_identity(cid), i)
    return list(picks.values())


def _trade_offers(run: Run, key: str):
    """The relics that may come for `key`: those of a similar price, or the nearest ones when there are too few."""
    import choice_relics
    from content import ARTIFACTS

    price = ARTIFACTS[key][1]
    away = lambda other: abs(ARTIFACTS[other][1] - price)
    pool = sorted(
        (k for k in choice_relics.relic_pool(run, (key,)) if ARTIFACTS[k][1] > 0),
        key=away,
    )
    near = [k for k in pool if away(k) <= TRADE_SPREAD]
    return near if len(near) >= RELIC_CHOICES else pool[:RELIC_CHOICES]


def _trade_relics(run: Run):
    """Relics the player may give up: not the starting one, a shadow relic, a fused one or one without a price."""
    import cursed_relics
    import relic_fusions
    from content import ARTIFACTS

    import campaign as g

    owned = run.get("artifacts", [])
    kept = (
        {run.get("starting_relic")}
        | set(run.get("cursed_artifacts", []))
        | set(cursed_relics.approved())
        | set(relic_fusions.KEYS)
    )
    # Without Broken Limiter a deck with more than 3 copies would not be legal (campaign_expansion.sell_relic).
    if owned.count("broken_limiter") == 1:
        copies = Counter(g.limit_identity(run["pool"][i]) for i in run["selected"])
        if max(copies.values(), default=0) > 3:
            kept.add("broken_limiter")
    return [
        key
        for key in dict.fromkeys(owned)
        if key not in kept
        and key in ARTIFACTS
        and ARTIFACTS[key][1] > 0
        and len(_trade_offers(run, key)) >= RELIC_CHOICES
    ]


def _rest_heal(run: Run):
    """The LP a rest would bring now, within the run's limit."""
    import approved_relics as ar
    import archetype_relics

    if not ar.can_heal(run, between=True):
        return 0
    room = archetype_relics.healing_limit(run) - run["lp"]
    return max(0, min(int(REST_LP * ar.heal_scale(run)), room))


def _available(run: Run, kind: str):
    """Whether this event has something to offer the run now, apart from the coins it costs."""
    import mod_modes
    import payment

    import campaign as g

    relicless = run.get("challenge_level") == -1
    if kind == "peddler":
        return (
            not relicless
            and _builds_deck(run)
            and bool(_peddler_cards(run))
            and len(_peddler_relics(run)) >= RELIC_CHOICES
        )
    if kind == "pact":
        # LP mean nothing to a run whose duels always start with the same amount.
        return (
            _builds_deck(run)
            and run["lp"] >= PACT_SHARE
            and g.fixed_start_lp(run) is None
            and bool(_pact_cards(run))
        )
    if kind == "wager":
        return not payment.in_lp(run)
    if kind == "contract":
        return not relicless and mod_modes.curse_count(run, 1) > 0
    if kind == "trade":
        return not relicless and bool(_trade_relics(run))
    if kind == "rest":
        return (
            not payment.in_lp(run)
            and g.fixed_start_lp(run) is None
            and _rest_heal(run) > 0
        )
    return False


KINDS = ("peddler", "pact", "wager", "contract", "trade", "rest")


# ---- The roll, with the opponents ----


def roll(run: Run, rng: Rng, want: int, free: bool = True, planned=None) -> bool:
    """Decide whether this screen, drawn with `want` opponents, holds an event; True takes one opponent's lane. The same
    encounter drawn again keeps the event it had. free: nobody else (a mod, Tag) sets this screen's opponents. planned: what the
    run's road (route_map.py) already says, instead of the chance.
    """
    import run_timeline

    if current(run):
        return want >= MIN_LANES
    run.pop("crossroads", None)
    log = run.get("crossroads_log") or {}
    if (
        not free
        or want < MIN_LANES
        or run["round"] == 0
        or run_timeline.is_boss(run)
        or run_timeline.journey(run)
        or run.get("secret_challenge")
        or run.get("encore_active")
        or run.get("raid")
        or run.get("history_mode") == "tag"
        or log.get("stretch") == _stretch(run)
        or (rng.random() >= CHANCE if planned is None else not planned)
    ):
        return False
    kinds = [
        kind
        for kind in KINDS
        if _available(run, kind) and run["gold"] >= COSTS.get(kind, 0)
    ]
    seen = log.get("seen", [])
    kinds = [kind for kind in kinds if kind not in seen] or kinds
    if not kinds:
        return False
    kind = rng.choice(kinds)
    run["crossroads"] = {
        "at": _at(run),
        "kind": kind,
        "seed": rng.randrange(2**32),
    }
    run["crossroads_log"] = {
        "stretch": _stretch(run),
        "seen": list(dict.fromkeys([*seen, kind])),
    }
    return True


def settle(run: Run, rng: Rng, curse_block) -> None:
    """Once the opponents are known: the contract's curse, one that works against each of them."""
    from challenge_levels import opening_curse_block
    from feedback_update import draw_curses

    event = current(run)
    if not event or event["kind"] != "contract" or event.get("curse"):
        return
    blocked = opening_curse_block(run).union(
        *(curse_block(run, opponent) for opponent in run["routes"])
    )
    drawn = draw_curses(
        rng,
        1,
        run.get("challenge_level", 0),
        run.get("persistent_curses", []),
        excluded=blocked,
    )
    if drawn:
        event["curse"] = drawn[0]
    else:
        run.pop("crossroads")


# ---- The player's side ----


def _open(run: Run):
    event = current(run)
    if not event or event.get("result") or run.get("stage") != "shop":
        raise ValueError("This event is over.")
    if run.get("relic_offer") or run.get("relic_picks"):
        raise ValueError("Choose your relic first.")
    if not _available(run, event["kind"]):
        raise ValueError("This event has nothing for you right now.")
    if run["gold"] < COSTS.get(event["kind"], 0):
        raise ValueError("Not enough coins")
    return event


def options(run: Run):
    """What the player picks from before accepting: card pool indices or relics, and how many."""
    kind = _open(run)["kind"]
    if kind == "peddler":
        return {"cards": _peddler_cards(run), "count": PEDDLER_CARDS}
    if kind == "pact":
        return {"cards": _pact_cards(run), "count": 1}
    if kind == "trade":
        return {"relics": _trade_relics(run), "count": 1}
    return {}


def _picked(allowed, picks, count):
    if (
        not isinstance(picks, list)
        or len(picks) != count
        or len(set(picks)) != count
        or any(pick not in allowed for pick in picks)
    ):
        raise ValueError("That choice is not available.")
    return picks


def _offer_relics(run: Run, pool, rng: Rng, title) -> None:
    import archetype_relics

    run["relic_offer"] = {
        "options": archetype_relics.sample(pool, RELIC_CHOICES, run, rng),
        "rerolls_left": 0,
        "title": title,
        "crossroads": True,
    }


def _take_card(run: Run, index: int):
    """One card out of the card pool; the deck, the saved decks and the new cards keep pointing at the same cards."""
    from mod_events import _remove_index

    cid = run["pool"][index]
    _remove_index(run, index)
    if index < len(run.get("guaranteed") or []):
        run["guaranteed"].pop(index)
    if index < run.get("new_cards_from", 0):
        run["new_cards_from"] -= 1
    if run.get("deck_slots"):
        run["deck_slots"] = [
            slot and [[i - (i > index), c] for i, c in slot if i != index]
            for slot in run["deck_slots"]
        ]
    return cid


def _spend(run: Run, coins: int) -> None:
    run["gold"] -= coins
    stats = run.setdefault("stats", {})
    stats["coins_spent"] = stats.get("coins_spent", 0) + coins


def accept(run: Run, picks=None):
    """Take the event with the player's picks; returns its result, which also stays on the run. Raises ValueError, with
    nothing paid, when it cannot be taken."""
    import campaign as g

    event = _open(run)
    kind = event["kind"]
    rng = random.Random(event["seed"])
    if kind == "peddler":
        named = _picked(_peddler_cards(run), picks, PEDDLER_CARDS)
        lost = sorted(rng.sample(sorted(named), PEDDLER_TAKES), reverse=True)
        result = {"cards": [_take_card(run, index) for index in lost]}
        # The deck is filled up again when it fell below its minimum.
        run["selected"] = run["selected"] + g.fill_picks(run)
        _offer_relics(run, _peddler_relics(run), rng, "The Peddler")
    elif kind == "pact":
        (index,) = _picked(_pact_cards(run), picks, 1)
        paid = run["lp"] // PACT_SHARE
        run["lp"] -= paid
        run["pool"].append(run["pool"][index])
        result = {"cards": [run["pool"][index]], "lp": paid}
    elif kind == "wager":
        _spend(run, WAGER_COST)
        won = rng.random() < 0.5
        if won:
            run["gold"] += WAGER_PRIZE
            run["stats"]["coins_earned"] = (
                run["stats"].get("coins_earned", 0) + WAGER_PRIZE
            )
        result = {"won": won}
    elif kind == "contract":
        result = {"curse": event["curse"]}
    elif kind == "trade":
        (key,) = _picked(_trade_relics(run), picks, 1)
        pool = _trade_offers(run, key)
        g.drop_relic(run, key)
        result = {"relic": key}
        _offer_relics(run, pool, rng, "The Trade")
    else:
        healed = _rest_heal(run)
        _spend(run, REST_COST)
        run["lp"] += healed
        result = {"lp": healed}
    event["result"] = result
    return result


# ---- The duel after it ----


def require_choice(run: Run) -> None:
    """The next duel waits until the relic of an accepted event is chosen."""
    if (run.get("relic_offer") or {}).get("crossroads"):
        raise ValueError("Choose your relic first.")


def _contract(run: Run):
    event = current(run)
    return (
        event if event and event["kind"] == "contract" and event.get("result") else None
    )


def duel_curses(run: Run, curses):
    """The duel's curses with the accepted contract's. Added after the relics that lift curses, or it would cost nothing."""
    event = _contract(run)
    return [*curses, event["curse"]] if event else curses


def contract_prize(run: Run) -> int:
    """Coins an accepted contract pays for winning this duel (0 without one)."""
    return CONTRACT_PRIZE if _contract(run) else 0
