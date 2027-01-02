"""The Synchro era outside the duel: cards and packs, the relics of game/relics/synchro_relics.py, the boss curses and the
duelists of assets/data/synchro-duelists.json. The relics' duel rules run in tests/js/synchro_relics.test.mjs.
"""

import random

import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import content
import passives
import pytest
import relic_fusions
import shop_rewards
import stall_weights
import storage
import synchro_duelists
import synchro_relics
from content import PACK_BY_ID
from deck_files import read

ASTRA, ROCCO = 1000, 1003
TUNER, SYNCHRO = synchro_relics.TYPE_TUNER, synchro_relics.TYPE_SYNCHRO
PACKS = ("EN-TDGS", "EN-CSOC", "DRAFT-ASTRA-VOSS")


def kind(cid):
    return g.BY_ID[cid]["data"]["type"]


@pytest.fixture
def astra():
    profile = {"unlocked": [*storage.profile()["unlocked"], ASTRA]}
    storage.write(storage.ROOT / "profile.json", profile)
    run = g.new_run(ASTRA)
    run["stage"] = "shop"
    return run


@pytest.mark.parametrize("pack", PACKS)
def test_the_packs_hold_known_cards_tuners_and_synchro_monsters(pack):
    cards = PACK_BY_ID[pack]["common"] + PACK_BY_ID[pack]["rare"]
    assert all(cid in g.BY_ID for cid in cards)
    assert any(kind(cid) & TUNER for cid in cards)
    assert any(kind(cid) & SYNCHRO for cid in cards)


def test_no_pendulum_card_is_in_the_game():
    assert not [c["name"] for c in g.CARDS if c["data"]["type"] & 0x1000000]


def test_synchro_monsters_are_sold_singly_only_to_a_run_with_a_tuner():
    plain = g.new_run(0)
    plain["pool"] = [c for c in plain["pool"] if not kind(c) & TUNER]
    assert not shop_rewards.owns_tuner([plain], g.BY_ID)
    plain["pool"].append(g.BY_NAME["Junk Synchron"]["id"])
    assert shop_rewards.owns_tuner([plain], g.BY_ID)


def test_astra_starts_with_a_synchro_summon_ready(astra):
    names = [g.BY_ID[cid]["name"] for cid in astra["pool"]]
    assert names.count("Junk Synchron") >= 2
    assert "Junk Warrior" in names and "Speed Warrior" in names
    assert "engine_revs" in astra["artifacts"]


def test_the_synchro_category_and_workshop_hold_the_same_cards():
    for name in ("Junk Synchron", "Stardust Dragon", "Synchro Strike"):
        assert shop_rewards.matches(g.BY_NAME[name], "synchro")
    assert not shop_rewards.matches(g.BY_NAME["Dark Magician"], "synchro")
    assert "synchron_workshop" in shop_rewards.category_relics("synchro")


def test_synchro_relics_wait_for_a_tuner_or_synchro_monster(astra):
    plain = g.new_run(0)
    plain["pool"] = [c for c in plain["pool"] if not kind(c) & (TUNER | SYNCHRO)]
    for key in (*synchro_relics.KEYS - {"engine_revs"}, "synchron_workshop"):
        assert campaign_expansion.shop_relic_eligible(astra, key), key
        assert not campaign_expansion.shop_relic_eligible(plain, key), key
    assert synchro_relics.eligible(astra, synchro_relics.SOUPED_UP_ENGINE)
    assert not synchro_relics.eligible(plain, synchro_relics.SOUPED_UP_ENGINE)


def test_the_fused_relics_recipes():
    for key, _, _, _, pieces in synchro_relics.FUSED:
        assert relic_fusions.RECIPES[key] == pieces
        assert all(piece in content.ARTIFACTS for piece in (key, *pieces))


def test_synchro_curses_only_come_when_they_matter(astra):
    rocco = read("rocco-brace-tier-3", {})["main"]
    plain = [g.BY_NAME["Dark Magician"]["id"]]
    blocked = synchro_relics.curse_block(astra, rocco)
    assert blocked == set()
    nobody = dict(astra, pool=plain)
    assert synchro_relics.curse_block(nobody, plain) == set(synchro_relics.CURSES)


def test_the_curses_reach_the_duel_script(astra):
    for key in synchro_relics.CURSES:
        plain = passives.script(dict(astra, curses=[]), telemetry=False)
        cursed = passives.script(dict(astra, curses=[key]), telemetry=False)
        assert len(cursed) > len(plain)


def test_the_duelists_numbers_and_decks():
    for index, row in synchro_duelists.OPPONENTS.items():
        assert content.CHARACTERS[index]["name"] == row["name"]
        assert index not in content.PLAYABLE_IDS
        assert row["reward_pack"] in PACK_BY_ID
        for tier, deck in row["tier_decks"].items():
            record = content.opponent_record(3 * (int(tier) - 1) + 1, index)
            assert len(record["main"]) == 40, deck
            assert any(kind(cid) & TUNER for cid in record["main"])
            assert all(kind(cid) & SYNCHRO for cid in record["extra"])
    assert content.CHARACTERS[ASTRA]["name"] == "Astra Voss"
    assert ASTRA in content.PLAYABLE_IDS


def test_rocco_waits_for_boss_duels():
    choices = [1001, 1002, ROCCO]
    assert ROCCO not in synchro_duelists.available(choices, False)
    assert ROCCO in synchro_duelists.available(choices, True)


def test_astra_meets_the_rivals_more_often():
    choices = content.eligible_opponents(4)
    rivals = synchro_duelists.rivals(ASTRA)
    rng = random.Random(7)

    def met(favoured):
        draws = (stall_weights.sample(rng, choices, 3, 2, favoured) for _ in range(300))
        return sum(any(i in rivals for i in drawn) for drawn in draws)

    assert met(rivals) > 3 * met(())


def test_a_whole_shop_and_route_for_astra(astra):
    for seed in range(20):
        g.restock(astra, random.Random(seed))
    assert any(item["kind"] == "single" for item in astra["shop"])
