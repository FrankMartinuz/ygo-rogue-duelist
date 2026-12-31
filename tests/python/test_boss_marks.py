"""Boss marks: one per boss beaten, saved at once, kept when the run is lost and never counted twice."""

import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import pytest
import storage

BOSS_ROUND = 2  # 0-based: the third duel is the first boss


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
