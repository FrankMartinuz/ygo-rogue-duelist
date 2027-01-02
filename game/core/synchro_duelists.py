"""The Synchro era's original duelists: Astra Voss (playable) and the rivals Iris Spina, Dottor Neuro and the boss Rocco
Brace. assets/data/synchro-duelists.json holds everything about them, so a new name or portrait is one edited row.

Their numbers start at first_id, far above the game's own list, because that list grows with every update of the original
game and saved runs keep duelists by number. content.py calls install() after its own duelists: the numbers in between are
filled with empty retired rows, as content.py does for a removed opponent.
"""

import json

import game_path

DATA = json.loads((game_path.DATA / "synchro-duelists.json").read_text(encoding="utf8"))
FIRST_ID = DATA["first_id"]
PLAYABLE = {row["character"]: row for row in DATA["playable"]}
OPPONENTS = {row["character"]: row for row in DATA["opponents"]}
# Opponents met only in boss duels.
BOSS_ONLY = frozenset(i for i, row in OPPONENTS.items() if row.get("boss_only"))
# How much likelier a duelist's own rivals are drawn than any other opponent (stall_weights.sample).
RIVAL_WEIGHT = 12.0
# Fields every duelist record has, as content.py writes them.
_BASE = dict(race="", attribute="", cards=[], type=2, bonus="", color="#e5c58a")
_EMPTY = dict(
    _BASE,
    name="",
    sprite="",
    background="",
    pack="EN-LOB",
    opponent_only=True,
    tier=1,
    theme="",
    starting_relic="none",
    retired=True,
)
# Fields of an opponent's row that its duelist record repeats.
_SHOWN = ("name", "sprite", "background", "tier", "theme")


def install(content) -> None:
    """Add the duelists to content's tables: CHARACTERS, PLAYABLE_IDS, PROGRESSION and TIER_EXCLUSIVE_OPPONENTS."""
    if len(content.CHARACTERS) > FIRST_ID:
        raise ValueError("The game's own duelists reached the Synchro era's numbers.")
    while len(content.CHARACTERS) < FIRST_ID:
        content.CHARACTERS.append(dict(_EMPTY))
    for index, row in sorted({**PLAYABLE, **OPPONENTS}.items()):
        if index != len(content.CHARACTERS):
            raise ValueError("The Synchro era's duelists must keep their numbers.")
        if index in PLAYABLE:
            record = {k: v for k, v in row.items() if k not in ("character", "unlock")}
            content.CHARACTERS.append({**_BASE, **record})
            content.PLAYABLE_IDS.append(index)
            content.PROGRESSION["starting_relics"][str(index)] = row["starting_relic"]
            content.PROGRESSION["unlocks"][str(index)] = row["unlock"]
        else:
            content.CHARACTERS.append(
                {
                    **_EMPTY,
                    **{k: row[k] for k in _SHOWN},
                    "pack": row["reward_pack"],
                }
            )
            del content.CHARACTERS[index]["retired"]
            content.TIER_EXCLUSIVE_OPPONENTS[index] = row


def rivals(character: int) -> tuple:
    """The opponents a duelist meets more often."""
    return tuple(PLAYABLE.get(character, {}).get("rivals", ()))


def available(choices, boss: bool) -> list:
    """The opponents of `choices` this duel may offer: boss-only ones just in boss duels."""
    return [i for i in choices if boss or i not in BOSS_ONLY]
