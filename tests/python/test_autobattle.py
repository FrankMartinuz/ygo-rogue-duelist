"""Autobattle (game/run/autobattle.py, user 2026-12-31): Duels the CPU played count for the run, not as feats."""

import random

import autobattle
import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import collector
import pytest
import run_records
import sleeve_progress
import storage

DECK_SIZE = 40


def finish(marked, round_number=8):
    """Wins one duel of a Normal run with a deck of monsters only, so 'normal_win' is met; returns the run."""
    rng = random.Random(1)
    run = g.new_run(0)
    monsters = [
        c["id"] for c in g.CARDS if c["data"]["type"] & 1 and not g.is_extra(c["id"])
    ]
    run["pool"] = monsters[:DECK_SIZE]
    run["selected"] = list(range(DECK_SIZE))
    run.update(stage="shop", round=round_number, active_seconds=600)
    g.routes(run, rng)
    run["opponent"] = run["routes"][0]
    g.prepare_duel(run, rng)
    result = {
        "protocol": 1,
        "id": run["duel"]["id"],
        "winner": 0,
        "lp": run["lp"],
        "events": [
            {"kind": "damage", "amount": 8000},
            {"kind": "sleeve_metrics", "summons": 1, "coinsTossed": 3},
        ],
        "reason": 1,
    }
    if marked:
        result[autobattle.MARK] = True
    g.finish_duel(run, result, rng)
    return run


def test_off_by_default_and_kept(save_dir):
    assert storage.default_settings()["autobattle"] is False
    (save_dir / "settings.json").write_text('{"autobattle": true}')
    assert storage.settings()["autobattle"] is True


def test_the_answer_marks_the_saved_duel():
    run = {"mobile_duel": {"responses": []}}
    assert not autobattle.duel_marked(run)
    autobattle.mark_duel(run)
    assert autobattle.duel_marked(run)
    assert not autobattle.duel_marked({})


def test_a_marked_win_pays_the_run_but_earns_no_feats():
    run = finish(marked=True)
    profile = storage.profile()
    assert run["stage"] == "complete" and run["autobattled"]
    assert run["last_gold"] > 0
    assert run["timeline"][-1]["autobattled"]
    assert profile["wins"] == 1 and profile["victories"] == 1
    assert not run.get("character_challenges")
    assert not run.get("sleeve_feats")
    assert not profile.get("sleeve_stats", {}).get("coinsTossed")
    assert not profile.get("best_hit")
    assert not profile.get("relicless_shop") and not profile.get("frugal_run")


def test_the_player_s_own_win_still_earns_them():
    run = finish(marked=False)
    profile = storage.profile()
    assert "autobattled" not in run and "autobattled" not in run["timeline"][-1]
    assert "normal_win" in run["character_challenges"]
    assert profile["sleeve_stats"]["coinsTossed"] == 3
    assert profile["best_hit"] == 8000
    assert profile["relicless_shop"] == 1


def test_own_duels_of_a_marked_run_still_count():
    run = finish(marked=False, round_number=3)
    run["autobattled"] = True
    assert "normal_win" in run["character_challenges"]
    assert not sleeve_progress._completed(dict(run, stage="complete"))


def test_its_coins_are_paid_but_count_for_no_sleeve():
    run = finish(marked=True, round_number=3)
    profile = {}
    sleeve_progress.observe(profile, run)
    assert run["gold"] >= run["last_gold"] > 0
    assert not profile["sleeve_stats"].get("coins")
    own = finish(marked=False, round_number=3)
    sleeve_progress.observe(profile, own)
    assert profile["sleeve_stats"]["coins"] == own["last_gold"]


def test_no_records_and_nothing_to_beat():
    earlier = {
        "id": "earlier:0",
        "result": "complete",
        "length": 9,
        "active_seconds": 9000,
        "stats": {"damage_dealt": 10},
    }
    run = {"stage": "complete", "active_seconds": 60, "stats": {}, "artifacts": []}
    marked = dict(run, autobattled=True)
    run_records.observe({"run_history": [earlier]}, marked)
    assert marked["run_records"] == []
    run_records.observe({"run_history": [dict(earlier, autobattled=True)]}, run)
    assert run["run_records"] == []


def test_the_history_row_and_save_slot_carry_the_mark():
    run = finish(marked=True)
    storage.archive_run(run)
    assert storage.profile()["run_history"][-1]["autobattled"]


def test_the_run_cannot_enter_ultimate_collector():
    run = finish(marked=True, round_number=3)
    storage.write(storage.run_path(1), run)
    with pytest.raises(ValueError, match="Autobattle"):
        collector.dispatch("import", {"source": 1, "slot": 1, "name": "Tester"})
