"""Challenge loadouts: each challenge counts only the duels it names, is kept when the run is lost, and opens variant 4."""

import achievement_model
import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import character_variants
import content
import mod_hooks
import pytest
import storage

YUGI, KAIBA, MAKO = 0, 1, 18
CHALLENGE = character_variants.CHALLENGE_VARIANT
BOSS_ROUND = 2  # 0-based: the third duel is the first boss
RITUAL_SUMMON = {
    "kind": "summon",
    "method": "special",
    "card": g.BY_NAME["Black Luster Soldier"]["id"],
}


@pytest.fixture(autouse=True)
def every_duelist_unlocked(save_dir):
    storage.write(save_dir / "profile.json", {"unlocked": content.PLAYABLE_IDS})


def set_deck(run, *names):
    """Makes the Main Deck exactly these cards."""
    run["pool"] = [g.BY_NAME[name]["id"] for name in names]
    run["selected"] = list(range(len(names)))


def play(run, won=True, round_number=0, events=()):
    """Finishes the duel of this round through the game's own finish_duel."""
    run.update(
        round=round_number,
        stage="duel",
        opponent=2,
        duel={"id": "test", "opponent": 2, "enemy_deck": [run["pool"][0]] * 40},
    )
    g.finish_duel(
        run,
        dict(
            protocol=1,
            id="test",
            winner=0 if won else 1,
            events=list(events),
            lp=4000 if won else 0,
        ),
    )
    if not won:
        g.update_profile(run)


def is_open(index):
    return character_variants.challenge_unlocked(storage.profile(), index)


def test_yugi_needs_three_won_ritual_duels_in_one_run():
    run = g.new_run(YUGI)
    play(run, events=[RITUAL_SUMMON, RITUAL_SUMMON])
    play(run)
    play(run, events=[RITUAL_SUMMON])
    assert not is_open(YUGI)
    second = g.new_run(YUGI)
    play(second, events=[RITUAL_SUMMON])
    assert not is_open(YUGI)
    play(run, events=[RITUAL_SUMMON])
    assert is_open(YUGI)
    assert run["loadout_unlocked"]


def test_a_lost_ritual_duel_does_not_count():
    run = g.new_run(YUGI)
    play(run, events=[RITUAL_SUMMON])
    play(run, events=[RITUAL_SUMMON])
    play(run, won=False, events=[RITUAL_SUMMON])
    assert not is_open(YUGI)


@pytest.mark.parametrize(
    "deck, round_number, opened",
    [
        (["Vorse Raider"], BOSS_ROUND, True),
        (["Vorse Raider", "Blue-Eyes White Dragon"], BOSS_ROUND, False),
        (["Vorse Raider"], 0, False),
    ],
)
def test_kaiba_beats_a_boss_without_blue_eyes(deck, round_number, opened):
    run = g.new_run(KAIBA)
    set_deck(run, *deck)
    play(run, round_number=round_number)
    assert is_open(KAIBA) is opened


@pytest.mark.parametrize(
    "deck, opened",
    [
        (["Fortress Whale", "Dark Hole"], True),
        (["Fortress Whale", "Vorse Raider"], False),
        (["Dark Hole"], False),
    ],
)
def test_mako_beats_a_boss_with_only_water_monsters(deck, opened):
    run = g.new_run(MAKO)
    set_deck(run, *deck)
    play(run, round_number=BOSS_ROUND)
    assert is_open(MAKO) is opened


def test_the_loadout_stays_open_when_the_run_is_lost():
    run = g.new_run(KAIBA)
    set_deck(run, "Vorse Raider")
    play(run, round_number=BOSS_ROUND)
    play(run, won=False, round_number=BOSS_ROUND + 1)
    assert run["stage"] == "gameover"
    assert is_open(KAIBA)


def test_easy_runs_open_nothing():
    run = g.new_run(KAIBA, easy=True)
    set_deck(run, "Vorse Raider")
    play(run, round_number=BOSS_ROUND)
    assert not is_open(KAIBA)


@pytest.mark.parametrize("index", [YUGI, KAIBA, MAKO])
def test_a_run_starts_with_the_loadout_once_it_is_open(index):
    with pytest.raises(ValueError, match="Locked"):
        g.new_run(index, variant=CHALLENGE)
    row = character_variants.CHALLENGE_LOADOUTS[str(index)]
    profile = storage.profile()
    profile["loadout_challenges"] = {str(index): row["challenge"]["target"]}
    storage.write(storage.ROOT / "profile.json", profile)
    run = g.new_run(index, variant=CHALLENGE)
    assert run["variant_name"] == row["name"]
    assert run["artifacts"] == [row["starting_relic"]]
    assert run["guaranteed"] == [g.BY_NAME[name]["id"] for name in row["cards"]]
    assert run["pack_ids"][2:] == row["supporting_packs"]


def test_duelists_without_a_challenge_loadout_refuse_it():
    with pytest.raises(ValueError):
        g.new_run(2, variant=CHALLENGE)


def test_the_achievement_shows_the_progress_and_is_announced_once():
    run = g.new_run(KAIBA)
    set_deck(run, "Vorse Raider")
    play(run, round_number=BOSS_ROUND)
    play(run, round_number=BOSS_ROUND)
    rows = {row["id"]: row for row in achievement_model.entries(storage.profile())}
    assert rows["loadout:1"]["done"]
    assert not rows["loadout:0"]["done"]
    notices = [row["id"] for row in storage.profile()["achievement_notices"]]
    assert notices.count("loadout:1") == 1


def test_an_old_room_profile_does_not_roll_the_progress_back():
    merged = storage.merge_room_profile(
        {"loadout_challenges": {"0": 1, "1": 1}}, {"loadout_challenges": {"0": 3}}
    )
    assert merged["loadout_challenges"] == {"0": 3, "1": 1}


def test_mods_keep_room_for_two_loadouts_and_can_hide_the_challenge_one(monkeypatch):
    kaiba = dict(content.CHARACTERS[KAIBA])
    characters = [*content.CHARACTERS]
    characters[KAIBA] = kaiba
    monkeypatch.setattr(content, "CHARACTERS", characters)
    row = {"starting_relic": "small", "supporting_packs": ["EN-MRL", "EN-PSV"]}
    mod_hooks._add_loadouts(
        content, KAIBA, [{**row, "name": "One"}, {**row, "name": "Two"}]
    )
    assert character_variants.loadout_name(kaiba, 2) == "One"
    assert character_variants.loadout_name(kaiba, CHALLENGE) == "Total Control"
    mod_hooks._hide_loadouts(kaiba, [CHALLENGE])
    assert character_variants.loadout_name(kaiba, CHALLENGE) is None
    assert character_variants.loadout_name(kaiba, 3) == "Two"
