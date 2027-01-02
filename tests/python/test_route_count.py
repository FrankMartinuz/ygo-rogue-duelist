"""How many opponents the screen before a duel offers (game/run/route_count.py): 2 to 5, most often 3."""

import random
from collections import Counter

import content
import mod_hooks
import pytest
import route_count
import tag_campaign

import campaign as g

YUGI = 0
ORDINARY_ROUND = 1
BOSS_ROUND = 2
SEEDS = 600


def offered(run, seed):
    """Lanes on a fresh screen: the opponents, and the event that may take one's place (crossroads_events.py)."""
    run.pop("crossroads", None)
    run.pop("crossroads_log", None)
    run.pop("road", None)
    g.routes(run, random.Random(seed))
    return len(run["routes"]) + bool(run.get("crossroads"))


def run_at(rd):
    run = g.new_run(YUGI)
    run["round"] = rd
    return run


def test_three_is_the_usual_count():
    run = run_at(ORDINARY_ROUND)
    seen = Counter(offered(run, seed) for seed in range(SEEDS))
    assert set(seen) == {2, 3, 4, 5}
    for count, weight in route_count.WEIGHTS.items():
        assert abs(seen[count] / SEEDS - weight / 100) < 0.07


@pytest.mark.parametrize("rd", [0, 3, 4, 6, 7])
def test_every_ordinary_duel_offers_two_to_five(rd):
    run = run_at(rd)
    assert {offered(run, seed) for seed in range(60)} == {2, 3, 4, 5}


def test_a_boss_duel_keeps_its_one_boss():
    run = run_at(BOSS_ROUND)
    assert {offered(run, seed) for seed in range(30)} == {1}


def test_reloading_the_run_keeps_the_screen():
    run = g.new_run(YUGI)
    before = list(run["routes"])
    g.save(run)
    for _ in range(5):
        assert g.load_run()["routes"] == before


def test_a_mods_count_goes_over_the_draw(monkeypatch):
    monkeypatch.setattr(mod_hooks, "route_screen", lambda run, boss: {"count": 7})
    run = run_at(ORDINARY_ROUND)
    assert {offered(run, seed) for seed in range(20)} == {7}


def test_every_opponent_a_mod_names_is_offered(monkeypatch):
    named = [i for i in content.eligible_opponents(ORDINARY_ROUND) if i != YUGI][:5]
    monkeypatch.setattr(mod_hooks, "route_override", lambda run, choices, boss: named)
    run = run_at(ORDINARY_ROUND)
    for seed in range(20):
        g.routes(run, random.Random(seed))
        # The stretch's planned boss never comes as an ordinary opponent.
        assert set(named) - {run["next_boss"]["opponent"]} <= set(run["routes"])
