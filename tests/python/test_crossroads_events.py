"""Events at the crossroads (game/run/crossroads_events.py): when they come, what each one does, and that they never bring
a boss closer."""

import copy
import json
import random

import approved_relics as ar
import content
import crossroads_events as events
import mobile_backend
import mod_hooks
import pytest
import run_timeline

import campaign as g

YUGI = 0


def priced_relics(run, count):
    import choice_relics

    return [k for k in choice_relics.relic_pool(run) if 40 <= content.ARTIFACTS[k][1]][
        :count
    ]


def fresh(run, rng=random):
    """The run's screen drawn from nothing: its road (route_map.py) is laid again."""
    run.pop("road", None)
    g.routes(run, rng)


def run_at(rd=1, level=0, gold=100):
    run = g.new_run(YUGI, random.Random(5), level=level)
    # A pool larger than the deck, with few copies of each card.
    spare = [c["id"] for c in g.CARDS if not g.is_extra(c["id"])][:40]
    run["pool"] += [cid for cid in spare if cid not in run["pool"]]
    g.auto_deck(run)
    run.update(round=rd, stage="shop", gold=gold, lp=5000)
    for key in ("crossroads", "crossroads_log", "road"):
        run.pop(key, None)
    return run


def with_event(kind, monkeypatch, **kw):
    run = run_at(**kw)
    monkeypatch.setattr(events, "KINDS", (kind,))
    if kind == "trade":
        run["artifacts"] += priced_relics(run, 2)
    for seed in range(200):
        fresh(run, random.Random(seed))
        if run.get("crossroads"):
            return run
    raise AssertionError("no event")


def win(run, seed=1):
    g.prepare_duel(run, random.Random(seed))
    run["stage"] = "duel"
    g.finish_duel(
        run,
        {
            "protocol": 1,
            "id": run["duel"]["id"],
            "winner": 0,
            "lp": 5000,
            "events": [],
        },
        random.Random(seed),
    )


def clear_choices(run):
    import cursed_relics

    if run.get("cursed_offer"):
        cursed_relics.choose(run, run["cursed_offer"]["options"][0])
    run.pop("reward_slots", None)


# ---- When they come ----


@pytest.mark.parametrize("rd", [0, 2, 5, 8])
def test_never_before_the_first_duel_or_a_boss(rd):
    run = run_at(rd)
    for seed in range(60):
        fresh(run, random.Random(seed))
        assert not run.get("crossroads")


def test_an_event_leaves_at_least_two_opponents():
    found = 0
    for seed in range(200):
        run = run_at()
        fresh(run, random.Random(seed))
        if run.get("crossroads"):
            found += 1
            assert len(run["routes"]) >= 2
    # 90% of the screens have the lanes for one, half of those get it.
    assert 60 <= found <= 120


def test_one_event_between_two_bosses():
    run = run_at(3)
    while not run.get("crossroads"):
        fresh(run)
    run["round"] = 4
    for seed in range(60):
        fresh(run, random.Random(seed))
        assert not run.get("crossroads")
    run["round"] = 6
    assert any(
        fresh(run, random.Random(seed)) or run.get("crossroads") for seed in range(60)
    )


def test_the_same_encounter_keeps_its_event(monkeypatch):
    run = with_event("wager", monkeypatch)
    before = dict(run["crossroads"])
    for seed in range(20):
        fresh(run, random.Random(seed))
        assert run["crossroads"] == before


def test_no_events_where_a_mod_sets_the_opponents(monkeypatch):
    run = run_at()
    monkeypatch.setattr(mod_hooks, "route_screen", lambda run, boss: {"count": 5})
    for seed in range(40):
        fresh(run, random.Random(seed))
        assert not run.get("crossroads") and len(run["routes"]) == 5


def test_the_relicless_level_only_meets_pact_wager_and_rest():
    seen = set()
    for seed in range(150):
        run = run_at(level=0)
        run.update(challenge_level=-1, artifacts=[])
        fresh(run, random.Random(seed))
        if run.get("crossroads"):
            seen.add(run["crossroads"]["kind"])
    assert seen == {"pact", "wager", "rest"}


def test_the_screen_after_an_event_forgets_it(monkeypatch):
    run = with_event("wager", monkeypatch)
    win(run)
    assert run_timeline.is_boss(run) and not run.get("crossroads")


# ---- The path to the bosses never gets shorter ----


@pytest.mark.parametrize("take", [True, False])
def test_the_duels_before_each_boss_stay_the_same(take):
    """A whole run with the save reloaded at every crossroads: 9 duels, bosses at 3, 6 and 9, with events in it."""
    met = 0
    for seed in range(4):
        run = run_at(0)
        run["stage"] = "draft"
        random.seed(seed)
        fresh(run)
        duels, bosses = 0, []
        while run["stage"] != "complete":
            run.update(gold=500, lp=5000)
            g.save(run)
            run = g.load_run()
            event = run.get("crossroads")
            rd, routes = run["round"], list(run["routes"])
            if event:
                met += 1
            if event and take:
                asked = events.options(run)
                picks = (asked.get("cards") or asked.get("relics") or [])[
                    : asked.get("count", 0)
                ]
                events.accept(run, picks)
                if run.get("relic_offer"):
                    import choice_relics

                    choice_relics.choose_relic(run, run["relic_offer"]["options"][0])
                g.save(run)
                run = g.load_run()
            assert (run["round"], run["routes"]) == (rd, routes)
            assert run["opponent"] in run["routes"]
            duels += 1
            if run_timeline.is_boss(run):
                bosses.append(duels)
            run["selected"] += g.fill_picks(run)
            win(run, seed)
            clear_choices(run)
        assert duels == 9 and bosses == [3, 6, 9]
    assert met


def test_an_event_is_taken_once(monkeypatch):
    run = with_event("wager", monkeypatch)
    events.accept(run)
    g.save(run)
    run = g.load_run()
    with pytest.raises(ValueError):
        events.accept(run)


# ---- What each one does ----


def test_peddler_takes_two_of_the_five_cards_for_a_relic(monkeypatch):
    run = with_event("peddler", monkeypatch)
    named = events.options(run)["cards"][:5]
    names = [run["pool"][i] for i in named]
    pool = list(run["pool"])
    lost = events.accept(run, named)["cards"]
    assert len(lost) == 2 and all(cid in names for cid in lost)
    assert sorted(run["pool"] + lost) == sorted(pool)
    assert not g.validate(run)
    offer = run["relic_offer"]
    assert len(offer["options"]) == 3 and not offer["rerolls_left"]
    assert all(0 < content.ARTIFACTS[k][1] <= 90 for k in offer["options"])
    with pytest.raises(ValueError, match="relic"):
        g.prepare_duel(run)


def test_peddler_stays_away_when_the_deck_could_not_be_rebuilt():
    run = run_at()
    run["pool"] = [run["pool"][i] for i in run["selected"]][: ar.minimum(run)]
    run["selected"] = list(range(len(run["pool"])))
    assert events._peddler_cards(run) == []


@pytest.mark.parametrize("picks", [None, [], [0], [0, 0, 1, 2, 3], [-1, 0, 1, 2, 3]])
def test_a_wrong_pick_costs_nothing(monkeypatch, picks):
    run = with_event("peddler", monkeypatch)
    before = copy.deepcopy(run)
    with pytest.raises(ValueError):
        events.accept(run, picks)
    assert run == before


def test_peddler_keeps_the_saved_decks_right(monkeypatch):
    import deck_slots

    run = with_event("peddler", monkeypatch)
    slot = [[i, run["pool"][i]] for i in run["selected"]]
    run["deck_slots"] = [slot] + [None] * (deck_slots.SLOTS - 1)
    events.accept(run, events.options(run)["cards"][:5])
    deck_slots.clean(run, run["deck_slots"])


def test_pact_costs_a_quarter_of_the_lp_for_a_copy(monkeypatch):
    run = with_event("pact", monkeypatch)
    index = events.options(run)["cards"][0]
    cid = run["pool"][index]
    owned = run["pool"].count(cid)
    events.accept(run, [index])
    assert run["lp"] == 3750
    assert run["pool"].count(cid) == owned + 1 <= 3


def test_pact_never_offers_a_fourth_copy():
    run = run_at()
    cid = run["pool"][run["selected"][0]]
    run["pool"] += [cid] * 3
    assert cid not in [run["pool"][i] for i in events._pact_cards(run)]


def test_wager_pays_or_not_and_a_reload_never_changes_it(monkeypatch):
    run = with_event("wager", monkeypatch)
    results = set()
    for seed in range(40):
        trial = copy.deepcopy(run)
        trial["crossroads"]["seed"] = seed
        again = copy.deepcopy(trial)
        won = events.accept(trial)["won"]
        assert events.accept(again)["won"] == won
        assert trial["gold"] == 100 - 40 + (90 if won else 0)
        results.add(won)
    assert results == {True, False}


def test_wager_needs_its_coins(monkeypatch):
    run = with_event("wager", monkeypatch)
    run["gold"] = 39
    with pytest.raises(ValueError, match="coins"):
        events.accept(run)
    assert run["gold"] == 39


def test_contract_curses_the_next_duel_only_and_pays_for_the_win(monkeypatch):
    run = with_event("contract", monkeypatch)
    plain = copy.deepcopy(run)
    # Relics that lift curses leave the contract's.
    run["artifacts"].append("protection_charm")
    curse = run["crossroads"]["curse"]
    events.accept(run)
    win(run)
    assert run["last_rewards"][events.CONTRACT_LABEL] == 100
    assert run["curses"] == [] and run["duel_curses"] == [curse]
    win(plain)
    assert events.CONTRACT_LABEL not in plain["last_rewards"]
    assert plain["duel_curses"] == []
    assert run["gold"] - plain["gold"] == 100


def test_trade_brings_a_relic_of_a_similar_price(monkeypatch):
    run = with_event("trade", monkeypatch)
    relics = events.options(run)["relics"]
    assert run["starting_relic"] not in relics
    key = relics[0]
    events.accept(run, [key])
    assert key not in run["artifacts"]
    offered = run["relic_offer"]["options"]
    assert len(offered) == 3 and key not in offered
    price = content.ARTIFACTS[key][1]
    assert all(abs(content.ARTIFACTS[k][1] - price) <= 20 for k in offered)


def test_trade_never_takes_shadow_relics():
    run = run_at()
    run["artifacts"] += ["cursed_blood_toll"]
    run["cursed_artifacts"] = ["cursed_blood_toll"]
    assert "cursed_blood_toll" not in events._trade_relics(run)


@pytest.mark.parametrize("lp,after", [(5000, 7000), (7500, 8000)])
def test_rest_heals_up_to_the_limit(monkeypatch, lp, after):
    run = with_event("rest", monkeypatch)
    run["lp"] = lp
    events.accept(run)
    assert (run["lp"], run["gold"]) == (after, 50)


def test_the_app_asks_and_accepts_through_its_commands(monkeypatch):
    run = with_event("pact", monkeypatch)
    g.save(run)
    monkeypatch.setattr(mobile_backend, "run", run)
    asked = json.loads(
        mobile_backend.dispatch(json.dumps({"action": "crossroads-options"}))
    )["result"]
    answer = json.loads(
        mobile_backend.dispatch(
            json.dumps({"action": "crossroads-accept", "value": asked["cards"][:1]})
        )
    )
    assert answer["run"]["crossroads"]["result"] == answer["result"]
    assert g.load_run()["crossroads"]["result"] == answer["result"]
