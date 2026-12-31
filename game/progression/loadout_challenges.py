"""The challenge that opens a duelist's third loadout (data/character-variants.json "challenge_loadouts").

character_progression calls duel() after every duel and credit() when the profile is refreshed from a run. Progress
counts within one run and is kept when that run is lost. Easy runs and mod modes without progress never reach credit()
(campaign_expansion.update_profile). The profile holds each duelist's best count in profile['loadout_challenges']
(string duelist index -> count).
"""

import character_variants
from game_types import Profile, Run

TYPE_MONSTER = 0x1  # EDOPro type bit of every monster card


def _only_attribute(cards, attribute):
    """True when the Main Deck has monsters and all of them have this Attribute."""
    monsters = [card for card in cards if card["data"]["type"] & TYPE_MONSTER]
    return bool(monsters) and all(card["attribute"] == attribute for card in monsters)


def _met(challenge, cards, metrics, boss):
    """True when a won duel with this Main Deck counts towards the challenge."""
    kind = challenge["kind"]
    if kind == "ritual_win":
        return metrics["ritual"] > 0
    if kind == "boss_without_card":
        return boss and all(card["name"] != challenge["card"] for card in cards)
    if kind == "boss_only_attribute":
        return boss and _only_attribute(cards, challenge["attribute"])
    raise ValueError(f"Unknown loadout challenge: {kind}")


def duel(run: Run, cards, metrics, won, boss) -> None:
    """Counts a won duel that meets the duelist's challenge on the run; `cards` is the Main Deck it was played with."""
    challenge = character_variants.challenge(run["character"])
    if not won or not challenge or run.get("secret_challenge"):
        return
    if _met(challenge, cards, metrics, boss):
        run["loadout_challenge"] = run.get("loadout_challenge", 0) + 1


def credit(profile: Profile, run: Run) -> None:
    """Keeps the run's count when it beats the profile's; safe to call repeatedly. The run that opens the loadout is
    marked for the end screen (loadout_unlocked)."""
    count = run.get("loadout_challenge", 0)
    index = run["character"]
    before = character_variants.challenge_progress(profile, index)
    if count <= before:
        return
    was_open = character_variants.challenge_unlocked(profile, index)
    profile.setdefault("loadout_challenges", {})[str(index)] = count
    if not was_open and character_variants.challenge_unlocked(profile, index):
        run["loadout_unlocked"] = True
