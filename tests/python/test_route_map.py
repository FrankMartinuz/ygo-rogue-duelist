"""The road of a run (game/run/route_map.py): seen ahead, never shorter, and kept with the save."""

import copy
import random
from collections import Counter

import crossroads_events as events
import mod_hooks
import pytest
import route_count
import route_map
import run_timeline

import campaign as g

YUGI = 0
ROADS = 400


def win(run, rng):
    """The campaign's own win, far enough for the next screen: the duel counted, then its opponents."""
    run["defeated_opponents"] = sorted(
        set(run.get("defeated_opponents", [])) | {run["opponent"]}
    )
    run["round"] += 1
    run["stage"] = "shop"
    if run["round"] < run_timeline.length(run):
        g.routes(run, rng)


def rows(run):
    return run["road"]["rows"]


def test_roads_keep_the_weights_and_never_cross():
    seen = Counter()
    for seed in range(ROADS):
        rng = random.Random(seed)
        parents = rng.randint(2, 5)
        row = route_map._second_row(rng, parents, True)
        links = row["links"]
        assert len(links) == parents and row["width"] <= route_map.WIDEST
        for i, (first, last) in enumerate(links):
            opponents = last - first + 1
            assert opponents >= 2
            seen[opponents + (i in row["event"])] += 1
        for before, after in zip(links, links[1:]):
            assert before[0] <= after[0] <= before[1] + 1 and before[1] <= after[1]
        assert {i for a, b in links for i in range(a, b + 1)} == set(
            range(row["width"])
        )
        if len(row["event"]) > 1:
            assert len(row["event"]) < parents
    total = sum(seen.values())
    for count, weight in route_count.WEIGHTS.items():
        assert abs(seen[count] / total - weight / 100) < 0.05


def test_the_next_opponents_are_the_ones_the_road_showed():
    for seed in range(12):
        rng = random.Random(seed)
        run = g.new_run(YUGI, rng)
        duels, bosses, met = 0, [], []
        while run["round"] < run_timeline.length(run):
            index, row = run["round"], rows(run)[run["round"]]
            event = events.current(run)
            if run_timeline.is_boss(run):
                bosses.append(duels + 1)
                assert len(run["routes"]) == 1
            else:
                assert 2 <= len(run["routes"]) + bool(event) <= 5
                assert len(run["routes"]) >= 2
                assert set(run["routes"]) <= {n["opponent"] for n in row["nodes"]}
                met += [index] if event else []
            run["opponent"] = rng.choice(run["routes"])
            stop = [n["opponent"] for n in row["nodes"]].index(run["opponent"])
            ahead = None
            if index + 1 < len(rows(run)) and not rows(run)[index + 1]["boss"]:
                ahead = copy.deepcopy(rows(run)[index + 1])
            won = run["round"]
            win(run, rng)
            duels += 1
            if ahead and not run_timeline.is_boss(run, won):
                first, last = ahead["links"][stop]
                shown = ahead["nodes"][first : last + 1]
                assert run["routes"] == [n["opponent"] for n in shown]
                for node in shown:
                    reward = run["route_rewards"][str(node["opponent"])]
                    assert (reward["key"], reward["pack"]) == (
                        node["key"],
                        node["pack"],
                    )
        assert duels == 9 and bosses == [3, 6, 9]
        assert 0 not in met and all(
            count == 1 for count in Counter(index // 3 for index in met).values()
        )


def test_the_road_is_saved_with_the_run():
    run = g.new_run(YUGI, random.Random(3))
    g.save(run)
    before = copy.deepcopy(run["road"])
    for _ in range(3):
        run = g.load_run()
        assert run["road"] == before


@pytest.mark.parametrize("rounds", [0, 1, 2, 4])
def test_a_run_from_before_the_road_keeps_its_screen(rounds):
    rng = random.Random(rounds)
    run = g.new_run(YUGI, rng)
    for _ in range(rounds):
        run["opponent"] = rng.choice(run["routes"])
        win(run, rng)
    run["stage"] = "draft"
    run.pop("road")
    kept = copy.deepcopy({k: run.get(k) for k in ("routes", "route_rewards", "round")})
    g.save(run)
    run = g.load_run()
    assert {k: run.get(k) for k in kept} == kept
    assert [n["opponent"] for n in rows(run)[rounds]["nodes"]] == kept["routes"]
    while run["round"] < run_timeline.length(run):
        run["opponent"] = rng.choice(run["routes"])
        win(run, rng)


def test_no_road_where_a_mod_sets_the_opponents(monkeypatch):
    monkeypatch.setattr(mod_hooks, "route_screen", lambda run, boss: {"count": 4})
    run = g.new_run(YUGI, random.Random(1))
    assert "road" not in run and len(run["routes"]) == 4


def test_a_boss_reroll_moves_the_boss_on_the_road():
    import boss_selection

    rng = random.Random(8)
    run = g.new_run(YUGI, rng)
    for _ in range(2):
        win(run, rng)
    run["gold"] = 999
    boss_selection.reroll(g, run, rng)
    assert rows(run)[2]["nodes"][0]["opponent"] == run["routes"][0]
