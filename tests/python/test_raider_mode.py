"""Raider mode (game/run/raider_mode.py): the starting deck, the steal after a win, the three defeats, and that it leaves
the profile and normal runs alone."""

import json
import random

import content
import mobile_backend
import pytest
import raider_mode as raider
import storage

import campaign as g

YUGI = 0


def play(run, won=True, lp=8000, rng=None):
    g.prepare_duel(run, random.Random(1))
    result = dict(
        protocol=1, id=run["duel"]["id"], winner=0 if won else 1, lp=lp, events=[]
    )
    g.finish_duel(run, result, rng or random.Random(1))


def take(run):
    if run["raid"]["steal"]:
        raider.steal(g, run, 0)


def test_starts_with_a_legal_deck_and_nothing_else():
    for character in filter(raider.can_play, content.PLAYABLE_IDS):
        run = dict(
            character=character, round=0, raid={}, artifacts=[], pool=[], selected=[]
        )
        owner, deck = raider.starting_deck(character, random.Random(character))
        run.update(pool=deck, selected=list(range(len(deck))))
        run["raid"] = dict(losses=0)
        assert not g.validate(run), content.CHARACTERS[owner]["name"]
    run = raider.new_run(g, YUGI, random.Random(1))
    assert run["artifacts"] == [] and run["gold"] == 0 and run["lp"] == 8000
    assert run["route_rewards"] == {} and run["revealed_opponents"] == run["routes"]
    assert all(sum(row) for row in run["raid"]["loot"].values())


def test_a_win_steals_one_of_three_cards():
    run = raider.new_run(g, YUGI, random.Random(1))
    play(run)
    offer = run["raid"]["steal"]
    assert len(set(offer["choices"])) == 3 and offer["brilliant"]
    assert all(c in run["duel"]["enemy_deck"] for c in offer["choices"])
    size = len(run["pool"])
    card = raider.steal(g, run, 2)
    assert card == offer["choices"][2] and run["pool"][size:] == [card]
    assert run["raid"]["stolen"][0]["card"] == card and run["round"] == 1
    with pytest.raises(ValueError):
        raider.steal(g, run, 0)


def test_wheel_weights_and_missing_rarities(monkeypatch):
    run = raider.new_run(g, YUGI, random.Random(1))
    run["duel"] = dict(enemy_deck=[1, 2, 3, 4, 5])
    rarity = {1: 0, 2: 0, 3: 0, 4: 1, 5: 1}
    monkeypatch.setattr(raider, "card_rarity", rarity.get)
    monkeypatch.setattr(g, "limit_identity", lambda cid: cid)
    run["lp"] = raider.BRILLIANT_LP - 1
    assert raider.make_steal(g, run, False)["weights"] == list(raider.WHEEL)
    assert raider.make_steal(g, run, True)["weights"] == list(raider.BRILLIANT_WHEEL)
    monkeypatch.setattr(raider, "WHEEL", (0, 0, 0, 100))
    offer = raider.make_steal(g, run, False)
    assert offer["rolled"] == 3 and offer["rarity"] == 1
    assert {4, 5} < set(offer["choices"]) and len(offer["choices"]) == 3


def test_third_defeat_ends_the_run():
    run = raider.new_run(g, YUGI, random.Random(1))
    for losses in (1, 2):
        routes = list(run["routes"])
        play(run, won=False, lp=0)
        assert run["stage"] == "draft" and run["raid"]["losses"] == losses
        assert run["round"] == 0 and run["lp"] == 8000 and run["routes"] == routes
    play(run, won=False, lp=0)
    assert run["stage"] == "gameover" and run["loss"]
    assert storage.run_history()[0]["raid"]["losses"] == 3


def test_nine_wins_complete_the_run_without_touching_progress():
    before = {
        k: v for k, v in storage.profile().items() if k not in ("run_history", "runs")
    }
    run = raider.new_run(g, YUGI, random.Random(2))
    bosses = 0
    for duel in range(9):
        bosses += len(run["routes"]) == 1
        assert not run.get("crossroads") and not any(run["route_curses"].values())
        play(run, lp=3000, rng=random.Random(duel))
        take(run)
        assert not g.validate(run)
    assert run["stage"] == "complete" and bosses == 3
    assert len(run["raid"]["stolen"]) == 8 and run["artifacts"] == []
    after = {
        k: v for k, v in storage.profile().items() if k not in ("run_history", "runs")
    }
    assert after == before


def test_backend_saves_and_reloads_the_open_steal():
    def send(action, value=None):
        return json.loads(
            mobile_backend.dispatch(json.dumps(dict(action=action, value=value)))
        )

    send("init")
    run = send("new", dict(character=YUGI, slot=1, raid=True))["run"]
    send("choose", run["routes"][0])
    duel = send("begin")["run"]
    send("finish", dict(winner=0, lp=8000, id=duel["duel"]["id"]))
    offer = mobile_backend.run["raid"]["steal"]
    again = send("select-slot", 1)["run"]
    assert again["raid"]["steal"] == offer and again["route_rewards"] == {}
    assert send("raid-steal", 1)["result"] == offer["choices"][1]
    assert "raid" not in send("new", dict(character=YUGI, slot=2))["run"]


def test_travels_the_road_without_events():
    for seed in range(40):
        rng = random.Random(seed)
        run = raider.new_run(g, YUGI, rng)
        while run["stage"] == "draft":
            road = run["road"]["rows"]
            assert not any(row["event"] for row in road)
            assert not run.get("route_rewards")
            assert set(run["raid"]["loot"]) == {str(i) for i in run["routes"]}
            if run["round"] % 3 == 1:
                ahead = [node["opponent"] for node in road[run["round"]]["nodes"]]
                assert set(run["routes"]) <= set(ahead)
            run["opponent"] = run["routes"][0]
            raider_win(run, rng)


def raider_win(run, rng):
    """raider_mode.finish's own win, without playing the duel."""
    run["defeated_opponents"] = sorted(
        {*run.get("defeated_opponents", []), run["opponent"]}
    )
    run["round"] += 1
    if run["round"] >= 9:
        run["stage"] = "complete"
    else:
        raider.draw_routes(g, run, rng)


@pytest.mark.parametrize("code", ["heartofthecards", "touchgrass"])
def test_codes_unlock_every_duelist(code):
    mobile_backend.dispatch(json.dumps(dict(action="cheat", value=code)))
    unlocked = storage.profile()["unlocked"]
    assert set(content.PLAYABLE_IDS) <= set(unlocked)
    names = {content.CHARACTERS[i]["name"] for i in content.PLAYABLE_IDS}
    assert {"Astra Voss", "Arkana"} <= names
    for character in content.PLAYABLE_IDS:
        assert g.new_run(character)["character"] == character
