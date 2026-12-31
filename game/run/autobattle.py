"""Autobattle (user, 2026-12-31): the CPU plays the player's Duels (android/web/src/duel/autobattle.js).

A Duel in which the CPU answered even one prompt counts for the run, its coins and the normal unlocks (Duels and runs won,
Challenge Levels). It earns no achievements (the "Win a duel with..." unlocks and card sleeves) and no records, and its run
cannot enter Ultimate Collector: otherwise the CPU could farm them. Millennium Puzzlebox does not count as Autobattle.

The client marks the answer it sends (mobile_backend "response"); the mark stays on the saved Duel, so closing the game
does not lose it.
"""

from game_types import Run

MARK = "autobattled"  # on run["mobile_duel"], the Duel's result, its timeline row, the run and its Run History row


def mark_duel(run: Run) -> None:
    """The CPU answered a prompt of the Duel being played."""
    run["mobile_duel"][MARK] = True


def duel_marked(run: Run) -> bool:
    """Whether the CPU answered a prompt of the Duel being played."""
    return bool((run.get("mobile_duel") or {}).get(MARK))


def note_coins(run: Run, coins: int) -> None:
    """Coins a marked Duel paid: the player keeps them, but they do not count towards the coin card sleeves."""
    run["autobattle_coins"] = run.get("autobattle_coins", 0) + coins


def played(row) -> bool:
    """Whether Autobattle played this Duel (its result or timeline row) or any Duel of this run (or its history row)."""
    return bool(row and row.get(MARK))
