"""Boss marks: one for every boss beaten, kept even when the run is lost later.

character_progression calls earn() after each duel and credit() when the profile is refreshed from a run. Easy runs and
mod modes without progress never reach credit() (campaign_expansion.update_profile), so they give no marks.
"""

from game_types import Profile, Run

MARKS_PER_BOSS = 1


def earn(run: Run, won, boss) -> None:
    """Counts the marks of a won boss duel on the run; secret challenges are no boss of the run."""
    if won and boss and not run.get("secret_challenge"):
        run["marks_earned"] = run.get("marks_earned", 0) + MARKS_PER_BOSS


def credit(profile: Profile, run: Run) -> None:
    """Moves the run's new marks to the profile; safe to call repeatedly (credited_marks is a per-run watermark)."""
    earned = run.get("marks_earned", 0)
    profile["marks_earned"] = profile.get("marks_earned", 0) + max(
        0, earned - run.get("credited_marks", 0)
    )
    run["credited_marks"] = earned
