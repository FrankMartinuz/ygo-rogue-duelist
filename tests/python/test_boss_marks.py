"""Boss marks: one per boss beaten, saved at once, kept when the run is lost and never counted twice."""

import json

import achievement_model
import boss_marks
import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import content
import pytest
import storage

BOSS_ROUND = 2  # 0-based: the third duel is the first boss

ASTRA_VOSS = 1000  # the Synchro era's duelist (assets/data/synchro-duelists.json)


def play(run, won, round_number):
    """Finishes the duel of this round through the game's own finish_duel."""
    run.update(
        round=round_number,
        stage="duel",
        opponent=1,
        duel={"id": "test", "opponent": 1, "enemy_deck": [run["pool"][0]] * 40},
    )
    result = dict(protocol=1, id="test", winner=0 if won else 1, events=[])
    g.finish_duel(run, {**result, "lp": 4000 if won else 0})
    if not won:
        g.update_profile(run)


def marks():
    return storage.profile()["marks_earned"]


@pytest.fixture
def run():
    return g.new_run(0)


def test_only_a_beaten_boss_gives_a_mark(run):
    play(run, True, 0)
    assert marks() == 0
    play(run, True, BOSS_ROUND)
    assert marks() == 1


def test_marks_stay_when_the_run_is_lost(run):
    play(run, True, BOSS_ROUND)
    play(run, False, BOSS_ROUND + 1)
    assert run["stage"] == "gameover"
    assert marks() == 1


def test_losing_to_a_boss_gives_no_mark(run):
    play(run, False, BOSS_ROUND)
    assert marks() == 0


def test_refreshing_the_profile_or_reloading_the_run_never_counts_twice(run):
    play(run, True, BOSS_ROUND)
    g.save(run)
    g.update_profile(g.load_run(storage.active_slot()))
    g.update_profile(run)
    assert marks() == 1


def test_a_full_run_gives_three_marks(run):
    for round_number in range(9):
        play(run, True, round_number)
    assert run["stage"] == "complete"
    assert marks() == 3


def test_easy_runs_give_no_marks():
    easy = g.new_run(0, easy=True)
    play(easy, True, BOSS_ROUND)
    assert marks() == 0


def test_an_old_profile_keeps_its_duelists_and_starts_without_marks(save_dir):
    storage.write(save_dir / "profile.json", {"unlocked": [0, 1, 2, 5], "won_as": [0]})
    profile = storage.profile()
    assert profile["unlocked"] == [0, 1, 2, 5]
    assert profile["marks_earned"] == 0


def test_an_old_room_profile_does_not_roll_marks_back():
    merged = storage.merge_room_profile({"marks_earned": 2}, {"marks_earned": 5})
    assert merged["marks_earned"] == 5


JOEY, IN_THE_CHAIN, BY_FEAT = 2, 9, 20


def save_profile(**fields):
    storage.write(storage.ROOT / "profile.json", fields)
    return storage.profile()


def test_two_marks_unlock_a_duelist_in_any_order():
    profile = save_profile(marks_earned=3)
    boss_marks.unlock(profile, IN_THE_CHAIN)
    assert IN_THE_CHAIN in profile["unlocked"]
    assert boss_marks.balance(profile) == 1


def test_marks_unlock_the_17_duelists_of_the_chain_and_astra_only():
    priced = [i for i in content.PLAYABLE_IDS if boss_marks.price(i)]
    assert priced == [*range(2, 19), ASTRA_VOSS]


@pytest.mark.parametrize(
    "marks, character",
    [(1, JOEY), (9, BY_FEAT), (9, 0), (9, 999)],
    ids=["too few marks", "unlocks by a feat", "already open", "no such duelist"],
)
def test_a_refused_unlock_changes_nothing(marks, character):
    profile = save_profile(marks_earned=marks)
    before = json.dumps(profile, sort_keys=True)
    with pytest.raises(ValueError):
        boss_marks.unlock(profile, character)
    assert json.dumps(profile, sort_keys=True) == before


def test_a_bought_duelist_stays_after_later_duels(run):
    profile = save_profile(marks_earned=2)
    boss_marks.unlock(profile, IN_THE_CHAIN)
    storage.write(storage.ROOT / "profile.json", profile)
    play(run, True, BOSS_ROUND)
    after = storage.profile()
    assert IN_THE_CHAIN in after["unlocked"]
    assert boss_marks.balance(after) == 1


def test_merging_an_old_room_profile_does_not_give_spent_marks_back():
    current = save_profile(marks_earned=2)
    old_copy = json.loads(json.dumps(current))
    boss_marks.unlock(current, JOEY)
    merged = storage.merge_room_profile(old_copy, current)
    assert JOEY in merged["unlocked"]
    assert boss_marks.balance(merged) == 0


def test_winning_a_run_no_longer_opens_the_next_duelist(run):
    for round_number in range(9):
        play(run, True, round_number)
    assert run["stage"] == "complete"
    assert not set(storage.profile()["unlocked"]) & set(range(2, 19))


def test_duelists_opened_by_the_old_chain_stay_open_and_done(run):
    save_profile(unlocked=[0, 1, 2, 4], won_as=[0, 2])
    play(run, True, BOSS_ROUND)
    profile = storage.profile()
    assert {0, 1, 2, 4} <= set(profile["unlocked"])
    rows = {row["id"]: row["done"] for row in achievement_model.entries(profile)}
    assert rows["character:2"] and rows["character:4"]
    assert not rows["character:6"]


@pytest.mark.parametrize("field", ["loop", "secret_challenge", "cheated"])
def test_endless_secret_and_cheated_bosses_give_no_marks(run, field):
    run[field] = 1
    boss_marks.earn(run, won=True, boss=True)
    assert "marks_earned" not in run
