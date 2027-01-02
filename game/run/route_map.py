"""The road of a run (user, 2027-01-02: "a road to travel, like Slay the Spire"): every loop's duels as rows of stops, with
the links between them, so the player sees what is ahead and the opponent picked now decides which ones come next.

  run['road'] = {"loop": n, "rows": [row, ...]}       one row for each duel of the loop, in order
  row = {"boss": bool,
         "width": stops in the row (opponents only),
         "links": [[first, last], ...]                for each stop of the row before (one for a stretch's first row):
                                                      the stops it leads to; roads never cross
         "event": [indexes of the stops before that lead past an event],
         "nodes": [{"opponent", "key", "label", "pack"}]}   once drawn: a stretch's two rows when the stretch starts

The shape of the whole loop is drawn with its first screen. What the rules of the opponent screen say still holds: 2 to 5
choices, most often 3 (route_count.WEIGHTS), an event only where 2 opponents stay beside it, never on the first screen and
at most one in a stretch (crossroads_events.py), and the same duels before each boss whatever road is taken.

Mods that set opponents or counts, run timelines, Tag, the loop challenger and secret challenges have no road: their
screen shows its opponents as it always did. A run saved before the road gets one on load, around the screen it is on.
"""

from game_types import Rng, Run

# Stops in the widest row: six still fit side by side on a phone.
WIDEST = 6
EVENT_KEEPS = 2  # opponents that stay beside an event
ORDERS = 20  # orders tried for a row's roads before the one that always fits


def _length(run: Run):
    import run_timeline

    return run_timeline.length(run)


def _is_boss(run: Run, round_index):
    import run_timeline

    return run_timeline.is_boss(dict(run, round=round_index))


def active(run: Run) -> bool:
    """Whether this run travels a road."""
    import mod_hooks
    import route_count
    import run_timeline

    if (
        run_timeline.journey(run)
        or run.get("encore_active")
        or run.get("secret_challenge")
        or run.get("history_mode") == "tag"
        or run["round"] >= _length(run)
    ):
        return False
    for index in range(_length(run)):
        ahead, boss = dict(run, round=index), _is_boss(run, index)
        if mod_hooks.route_screen(ahead, boss).get("count") or route_count.modded(
            ahead, boss
        ):
            return False
    return True


# ---- The shape ----


def _draw_count(rng: Rng) -> int:
    import route_count

    return rng.choices(
        list(route_count.WEIGHTS), weights=list(route_count.WEIGHTS.values())
    )[0]


def _roll_event(rng: Rng) -> bool:
    import crossroads_events

    return rng.random() < crossroads_events.CHANCE


def _first_row(rng: Rng, event_allowed):
    """A stretch's first row: every stop can be reached."""
    count = _draw_count(rng)
    event = event_allowed and count > EVENT_KEEPS and _roll_event(rng)
    width = count - event
    return {
        "boss": False,
        "width": width,
        "links": [[0, width - 1]],
        "event": [0] if event else [],
    }


def _windows(rng: Rng, counts):
    """For each count, in order, the neighbouring stops it leads to; None when two roads would have to cross."""
    links = []
    for i, count in enumerate(counts):
        if not links:
            links.append([0, count - 1])
            continue
        first, last = links[-1]
        lowest = max(first, last + 1 - count)
        highest = min(last + 1, WIDEST - max(counts[i:]))
        if lowest > highest:
            return None
        start = min(max(first + rng.choice((1, 1, 2)), lowest), highest)
        links.append([start, start + count - 1])
    return links


def _second_row(rng: Rng, parents, event_allowed):
    """A stretch's second row: each stop before it leads to its own 2 to 5 neighbours, and the roads never cross."""
    drawn = [_draw_count(rng) for _ in range(parents)]
    event = []
    if event_allowed and _roll_event(rng):
        event = [i for i, count in enumerate(drawn) if count > EVENT_KEEPS]
        # One road goes round the event, so that meeting it is a choice.
        if len(event) > 1 and len(event) == parents:
            event.remove(rng.choice(event))
    # (opponents, passes the event): the event takes one opponent's place.
    roads = [(count - (i in event), i in event) for i, count in enumerate(drawn)]
    links = _windows(rng, [count for count, _ in roads])
    for _ in range(ORDERS):
        if links:
            break
        rng.shuffle(roads)
        links = _windows(rng, [count for count, _ in roads])
    if not links:
        # The widest first always fits.
        roads.sort(reverse=True)
        links = _windows(rng, [count for count, _ in roads])
    return {
        "boss": False,
        "width": links[-1][1] + 1,
        "links": links,
        "event": [i for i, (_, passes) in enumerate(roads) if passes],
    }


def _shape(run: Run, rng: Rng):
    rows, opening = [], True
    event_met = bool(run.get("raid"))  # Raider runs (raider_mode.py) meet no events
    for index in range(_length(run)):
        if _is_boss(run, index):
            before = rows[-1]["width"] if rows else 1
            rows.append(
                {"boss": True, "width": 1, "links": [[0, 0]] * before, "event": []}
            )
            event_met, opening = bool(run.get("raid")), True
            continue
        allowed = index > 0 and not event_met
        row = (
            _first_row(rng, allowed)
            if opening
            else _second_row(rng, rows[-1]["width"], allowed)
        )
        event_met, opening = event_met or bool(row["event"]), False
        rows.append(row)
    return rows


def current(run: Run):
    """The run's road, or None when it has none for the loop it is in."""
    road = run.get("road")
    if (
        isinstance(road, dict)
        and road.get("loop") == run.get("loop", 0)
        and len(road.get("rows") or []) == _length(run)
    ):
        return road
    return None


# ---- The screen the run is on ----


def _reached(run: Run, rows):
    """The stop of the row before that was beaten, by its place, or None."""
    beaten = set(run.get("defeated_opponents", []))
    nodes = rows[run["round"] - 1].get("nodes") or []
    return next((i for i, node in enumerate(nodes) if node["opponent"] in beaten), None)


def _still_good(run: Run, nodes) -> bool:
    """Whether the opponents and packs drawn for this screen can still be met (mods and content may have changed)."""
    from content import PACKS, deck_round, eligible_opponents

    eligible = eligible_opponents(deck_round(run), run.get("loop", 0))
    packs = {pack["id"] for pack in PACKS}
    beaten = set(run.get("defeated_opponents", []))
    return all(
        node["opponent"] in eligible
        and node["opponent"] not in beaten
        and node["opponent"] != run["character"]
        and node["pack"] in packs
        for node in nodes
    )


def plan(run: Run, rng: Rng):
    """What the road says about the screen being drawn: {"count", "event", "nodes" (when already drawn)}, or None when
    the screen draws its own. Lays the loop's road first when it has none."""
    if not active(run):
        run.pop("road", None)
        return None
    if not current(run):
        run["road"] = {"loop": run.get("loop", 0), "rows": _shape(run, rng)}
    rows = run["road"]["rows"]
    row = rows[run["round"]]
    if row["boss"]:
        return None
    if run["round"] == 0 or rows[run["round"] - 1]["boss"]:
        return {"count": row["width"], "event": bool(row["event"]), "nodes": None}
    stop = _reached(run, rows)
    if stop is None or stop >= len(row["links"]) or not row.get("nodes"):
        return None
    first, last = row["links"][stop]
    nodes = row["nodes"][first : last + 1]
    if not nodes or not _still_good(run, nodes):
        return None
    return {"count": len(nodes), "event": stop in row["event"], "nodes": nodes}


def rewards(run: Run, nodes, rng: Rng):
    """route_rewards for stops drawn earlier: the boost and the pack they showed, and a relic that suits the run now."""
    import shop_rewards

    relics = shop_rewards.route_relics(
        [node["key"] for node in nodes],
        [slot < shop_rewards.CATEGORY_WEIGHTED_SLOTS for slot in range(len(nodes))],
        run,
        rng,
    )
    out = {}
    for node, relic in zip(nodes, relics):
        out[str(node["opponent"])] = {
            key: node[key] for key in ("key", "label", "pack")
        }
        if relic:
            out[str(node["opponent"])]["relic"] = relic
    return out


def _nodes(run: Run, rewarded):
    return [
        {
            "opponent": opponent,
            **{
                key: (rewarded.get(str(opponent)) or {}).get(key)
                for key in ("key", "label", "pack")
            },
        }
        for opponent in run["routes"]
    ]


def settle(run: Run, rng: Rng, choose) -> None:
    """Once the screen's opponents are known: puts them on the road and draws the stretch's next row, so it can be seen
    from here. choose is campaign's route_choices."""
    road = current(run)
    if not road:
        return
    rows, index = road["rows"], run["round"]
    row = rows[index]
    drawn = [node["opponent"] for node in row.get("nodes") or []]
    if not set(run["routes"]) <= set(drawn):
        # A first row, a boss, or a screen that did not follow the road: these are its stops.
        row["nodes"] = _nodes(run, run.get("route_rewards") or {})
        row["width"] = len(row["nodes"])
        before = rows[index - 1]["width"] if index else 1
        opening = index == 0 or rows[index - 1]["boss"]
        row["links"] = [[0, row["width"] - 1] for _ in range(1 if opening else before)]
    if index + 1 >= len(rows):
        return
    ahead = rows[index + 1]
    if ahead["boss"]:
        ahead["links"] = [[0, 0]] * row["width"]
    elif not row["boss"] and not ahead.get("nodes"):
        _draw_ahead(run, rng, choose, index + 1)


def _draw_ahead(run: Run, rng: Rng, choose, index) -> None:
    import boss_preview
    import shop_rewards
    import stall_weights
    import storage

    rows = run["road"]["rows"]
    row = rows[index]
    if len(row["links"]) != rows[index - 1]["width"]:
        # The screen before has another number of stops than the road was drawn with.
        row = rows[index] = _second_row(
            rng, rows[index - 1]["width"], bool(row["event"])
        )
        if index + 1 < len(rows) and rows[index + 1]["boss"]:
            rows[index + 1]["links"] = [[0, 0]] * row["width"]
    ghost = dict(run, round=index)
    boss = boss_preview.planned(run)
    avoid = (*run["routes"], *((boss["opponent"],) if boss else ()))
    choices = stall_weights.early_choices(ghost, choose(ghost, rng, avoid=avoid))
    if len(choices) < row["width"]:
        return  # too few duelists left: that screen draws its own
    opponents = stall_weights.sample(
        rng, choices, row["width"], stall_weights.tier(ghost)
    )
    drawn = shop_rewards.route_rewards(opponents, rng, storage.profile(), ghost)
    row["nodes"] = _nodes(dict(run, routes=opponents), drawn)


def ensure(run: Run, rng: Rng, choose) -> bool:
    """A run saved before the road, or whose mods were turned off, gets one on load around the screen it is on. True when
    the run changed."""
    if (
        current(run)
        or run.get("stage") not in ("draft", "shop")
        or not run.get("routes")
        or run["round"] >= _length(run)
        or not active(run)
    ):
        return False
    rows = _shape(run, rng)
    beaten = [
        entry.get("opponent")
        for entry in run.get("history", [])
        if entry.get("loop", 0) == run.get("loop", 0)
    ]
    # The duels already fought: a single road through the opponents met.
    for index in range(run["round"]):
        opponent = beaten[index] if index < len(beaten) else None
        rows[index].update(
            width=1,
            links=[[0, 0]],
            event=[],
            nodes=[{"opponent": opponent, "key": None, "label": None, "pack": None}],
        )
    row = rows[run["round"]]
    if row["boss"]:
        row["links"] = [[0, 0]]
    else:
        import crossroads_events

        row["event"] = [0] if crossroads_events.current(run) else []
    run["road"] = {"loop": run.get("loop", 0), "rows": rows}
    settle(run, rng, choose)
    return True
