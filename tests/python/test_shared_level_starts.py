"""Shared Challenge Level starts (user, 2026-12-30): one duelist's clear opens the next level for all, up to Level 6.

The cases are shared with tests/js/shared_level_starts.test.mjs, which checks the screen's copy of the rule.
"""

import json
from pathlib import Path

import challenge_levels
import pytest
import storage

FIXTURE = Path(__file__).parent / "fixtures/shared_level_starts.json"
CASES = json.loads(FIXTURE.read_text(encoding="utf8"))["cases"]
WINNER, OTHER = 0, 9


@pytest.mark.parametrize("case", CASES, ids=lambda case: case["name"])
def test_open_levels(case, monkeypatch):
    mod_texts = ["Mod level"] * case.get("mod_levels", 0)
    monkeypatch.setattr(
        challenge_levels, "DESCRIPTIONS", challenge_levels.DESCRIPTIONS + mod_texts
    )
    profile = {"character_levels": case["levels"]}
    assert challenge_levels.shared_start(profile) == case["shared"]
    for duelist, level in case["open"].items():
        assert challenge_levels.unlocked(profile, duelist) == level


def test_a_win_opens_the_next_level_but_stays_the_winners_own_clear():
    profile = {}
    challenge_levels.award(profile, {"character": WINNER, "challenge_level": 5})
    assert challenge_levels.unlocked(profile, OTHER) == 6
    assert profile["character_levels"] == {str(WINNER): 5}
    assert challenge_levels.highest(profile, OTHER) == -1


def test_the_run_end_announces_a_newly_opened_level():
    profile = {"character_levels": {str(WINNER): 2}}
    run = {"character": OTHER, "challenge_level": 3}
    challenge_levels.award(profile, run)
    assert run["level_unlocked"] == 4


def test_the_run_end_does_not_announce_a_level_that_was_already_open():
    profile = {"character_levels": {str(WINNER): 5}}
    run = {"character": OTHER, "challenge_level": 2}
    challenge_levels.award(profile, run)
    assert "level_unlocked" not in run
    # The duelist's own progress is still recorded, and the picker still moves on.
    assert profile["character_levels"][str(OTHER)] == 2
    assert profile["character_last_levels"][str(OTHER)] == 3


def test_validate_accepts_shared_levels_and_refuses_closed_ones(monkeypatch):
    profile = {"character_levels": {str(WINNER): 2}}
    monkeypatch.setattr(storage, "profile", lambda: profile)
    assert challenge_levels.validate(OTHER, 3) == 3
    with pytest.raises(ValueError, match="Beat the previous level first."):
        challenge_levels.validate(OTHER, 4)
