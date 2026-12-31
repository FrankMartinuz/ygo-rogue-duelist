"""Boss marks: one for every boss beaten, kept even when the run is lost later, spent to unlock duelists.

character_progression calls earn() after each duel and credit() when the profile is refreshed from a run. Easy runs and
mod modes without progress never reach credit() (campaign_expansion.update_profile), so they give no marks.

The profile keeps marks_earned, which only grows, and marks_duelists, the duelists bought. What is left to spend is
worked out from the two, so merging two copies of a profile (Tag rooms, imports) never gives spent marks back. The price
is "marks" in assets/data/character-progression.json; duelists without it cannot be bought. Their metric there,
"bought_with_marks", is never counted in the profile, so nothing but unlock() opens them.
"""

import content
from game_types import Profile, Run

MARKS_PER_BOSS = 1


def earn(run: Run, won, boss) -> None:
    """Counts the mark of a won boss duel on the run. None for Endless loops, secret challenges and cheated runs."""
    excluded = run.get("loop") or run.get("secret_challenge") or run.get("cheated")
    if won and boss and not excluded:
        run["marks_earned"] = run.get("marks_earned", 0) + MARKS_PER_BOSS


def credit(profile: Profile, run: Run) -> None:
    """Moves the run's new marks to the profile; safe to call repeatedly (credited_marks is a per-run watermark)."""
    earned = run.get("marks_earned", 0)
    profile["marks_earned"] = profile.get("marks_earned", 0) + max(
        0, earned - run.get("credited_marks", 0)
    )
    run["credited_marks"] = earned


def price(character: int):
    """Marks that unlock this duelist, or None when marks cannot unlock it."""
    return content.PROGRESSION["unlocks"].get(str(character), {}).get("marks")


def balance(profile: Profile) -> int:
    """Marks left to spend."""
    spent = sum(price(i) or 0 for i in profile.get("marks_duelists", []))
    return max(0, profile.get("marks_earned", 0) - spent)


def unlock(profile: Profile, character: int) -> None:
    """Spends the duelist's price and unlocks it; raises ValueError when it is open, has no price or costs too much."""
    cost = price(character)
    if cost is None or character in profile["unlocked"]:
        raise ValueError("Marks cannot unlock this duelist.")
    if balance(profile) < cost:
        raise ValueError("Not enough marks.")
    profile["marks_duelists"] = sorted({*profile.get("marks_duelists", []), character})
    profile["unlocked"] = sorted({*profile["unlocked"], character})
