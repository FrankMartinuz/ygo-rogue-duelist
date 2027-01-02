"""Adds the first wave of the Synchro era: The Duelist Genesis and Crossroads of Chaos, the first two boosters of the 5D's
years, and the Synchro cards of the 5D's Starter Deck (Junk Synchron, Junk Warrior...), which join The Duelist Genesis.

The cards are outside the era cutoff, so like the Toon cards (tools/add_nov23_toon_cards.py) they go into
data/era-cards.json and data/opponent-card-exceptions.json, each marked "era": "synchro". Card data and English text come
from runtime/expansions/cards.cdb, set lists and rarities from YGOJSON, the official text in the other languages from
mycard's locale databases. Left out: cards that only help archetypes the game does not have (UNSUPPORTED_SETCODES,
UNSUPPORTED_NAMES). Run tools/card_price_tiers.py, tools/pack_strength.py and tools/generate_archetypes.py afterwards.

Usage: python tools/add_synchro_era.py <ygojson dir> <mycard locales dir>   (cards, packs and translations)
       python tools/add_synchro_era.py --art                               (downloads missing pictures from YGOPRODeck)
Never overwrites an existing card, pack, translation or picture; re-running changes nothing.
"""

import json
import runpy
import sqlite3
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ERA = "synchro"
SETCODE_BASE = 0xFFF  # the low 12 bits of a set code name the archetype
# Gladiator Beast, Lightsworn, Six Samurai, Neos, Elemental HERO.
UNSUPPORTED_SETCODES = {0x19, 0x38, 0x3D, 0x9, 0x8}
UNSUPPORTED_NAMES = {"Charge of the Light Brigade", "Geartown"}
STARTER_DECK = "Starter Deck: Yu-Gi-Oh! 5D's"
STARTER_CARDS = {
    "Tune Warrior",
    "Water Spirit",
    "Sonic Chick",
    "Junk Synchron",
    "Speed Warrior",
    "Magna Drago",
    "Frequency Magician",
    "Synchro Boost",
    "Synch Blast Wave",
    "Synch Realm",
    "Double Summon",
    "Scrap-Iron Scarecrow",
    "Junk Warrior",
    "Gaia Knight, the Force of Earth",
    "Colossal Fighter",
}
BOOSTERS = [
    {
        "id": "EN-TDGS",
        "name": "The Duelist Genesis",
        "code": "TDGS",
        "date": "2008-09-02",
        "extra": (STARTER_DECK, STARTER_CARDS),
    },
    {
        "id": "EN-CSOC",
        "name": "Crossroads of Chaos",
        "code": "CSOC",
        "date": "2008-11-18",
        "extra": None,
    },
]
# YGOJSON rarity -> the game's label. Ultimate and Ghost printings are second versions of Ultra Rares.
LABELS = {
    "common": "Common",
    "shortprint": "Common",
    "rare": "Rare",
    "super": "Super Rare",
    "ultra": "Ultra Rare",
    "ultimate": "Ultra Rare",
    "ghost": "Ultra Rare",
    "secret": "Secret Rare",
}
PULL_RATES = {"Super Rare": 3, "Ultra Rare": 5, "Secret Rare": 10}
PACK_SIZE = 9
TYPE_TUNER, TYPE_SYNCHRO = 0x1000, 0x2000
RACE_PSYCHIC = 0x100000
ART_URL = "https://images.ygoprodeck.com/images/{kind}/{name}.jpg"
ART_PAUSE = 0.2  # seconds between downloads; the service allows 20 requests a second

toon = runpy.run_path(
    str(ROOT / "tools/add_nov23_toon_cards.py"), run_name="synchro_era"
)


def read(path):
    return json.loads(Path(path).read_text(encoding="utf8"))


def write(path, data, **style):
    Path(path).write_text(
        json.dumps(data, ensure_ascii=False, **style) + "\n", encoding="utf8"
    )


def setcodes_of(packed):
    """The up to four 16-bit archetype codes the database packs into one number."""
    return [
        (packed >> shift) & 0xFFFF
        for shift in (0, 16, 32, 48)
        if (packed >> shift) & 0xFFFF
    ]


def frame_name(card_type):
    if card_type & TYPE_SYNCHRO:
        return "Synchro Monster"
    if card_type & TYPE_TUNER:
        return "Tuner Monster"
    return toon["kind"](card_type)


def card_row(db, card_id, date, labels, pack_name):
    """One card as data/era-cards.json stores it."""
    _, _, alias, setcode, card_type, atk, defense, level, race, attribute, _ = (
        db.execute("select * from datas where id=?", (card_id,)).fetchone()
    )
    text = db.execute("select * from texts where id=?", (card_id,)).fetchone()
    monster = card_type & 1
    races = {**toon["RACES"], RACE_PSYCHIC: "Psychic"}
    return {
        "id": card_id,
        "name": text[1],
        "desc": text[2].replace("\r\n", "\n"),
        "type": frame_name(card_type),
        "race": races[race] if monster else toon["spell_race"](card_type),
        "attribute": toon["ATTRIBUTES"].get(attribute, ""),
        "level": level & 0xFF,
        "atk": atk if monster else 0,
        "defense": defense if monster else 0,
        "date": date,
        "sets": [{"name": pack_name, "rarity": labels[0]}],
        "image": ART_URL.format(kind="cards", name=card_id),
        "data": {
            "code": card_id,
            "alias": alias,
            "setcodes": setcodes_of(setcode),
            "type": card_type,
            "level": level & 0xFF,
            "attribute": attribute,
            "race": str(race),
            "attack": atk if monster else 0,
            "defense": defense if monster else 0,
            "lscale": 0,
            "rscale": 0,
            "link_marker": 0,
        },
        "strings": [hint or "" for hint in text[3:19]],
        "era": ERA,
    }


def checklist(sets, raw, db, set_name):
    """{card id: [rarity labels]} of a set's English printing, in print order, without the unsupported cards."""
    card_set = next(s for s in sets if s["name"].get("en") == set_name)
    found = {}
    for content in card_set["contents"]:
        if "en" not in content.get("locales", []):
            continue
        for printing in content["cards"]:
            for password in raw[printing["card"]].get("passwords", []):
                row = db.execute(
                    "select id,alias,setcode,name from datas join texts using(id) where id=?",
                    (int(password),),
                ).fetchone()
                if row:
                    break
            else:
                raise ValueError(f"not in cards.cdb: {printing['card']}")
            codes = {code & SETCODE_BASE for code in setcodes_of(row[2])}
            if codes & UNSUPPORTED_SETCODES or row[3] in UNSUPPORTED_NAMES:
                continue
            labels = found.setdefault(row[1] or row[0], [])
            label = LABELS[printing["rarity"]]
            if label not in labels:
                labels.append(label)
    return found


def booster(row, rarities, source):
    common = [cid for cid, labels in rarities.items() if labels == ["Common"]]
    rare = [cid for cid in rarities if cid not in common]
    return {
        "id": row["id"],
        "name": row["name"],
        "region": "EN",
        "code": row["code"],
        "date": row["date"],
        "image": ART_URL.format(kind="sets", name=row["code"]),
        "common": sorted(common),
        "rare": sorted(rare),
        "size": PACK_SIZE,
        "rarities": {str(cid): labels for cid, labels in rarities.items()},
        "rare_display": rare,
        "rarity_source": source,
        "pull_rates": PULL_RATES,
        "pull_rates_source": "Game pull rates of the other real sets, docs/PULL-RATES.md",
        "era": ERA,
    }


def add_translations(ids, locales):
    for lang, folder in toon["LANGS"].items():
        path = ROOT / f"assets/data/i18n/cards/{lang}.json"
        table = read(path)
        local = sqlite3.connect(Path(locales) / folder / "cards.cdb")
        columns = ",".join(f"str{i}" for i in range(1, 17))
        missing = []
        for card_id in ids:
            row = local.execute(
                f"select name,desc,{columns} from texts where id=?", (card_id,)
            ).fetchone()
            if not row:
                missing.append(card_id)
                continue
            hints = [hint or "" for hint in row[2:]]
            while hints and not hints[-1]:
                hints.pop()
            table.setdefault(
                str(card_id), [row[0], (row[1] or "").replace("\r\n", "\n"), hints]
            )
        path.write_text(
            json.dumps(table, ensure_ascii=False, separators=(",", ":")),
            encoding="utf8",
        )
        print(lang, len(ids) - len(missing), "texts, missing", missing)


def main(ygojson, locales):
    sets = read(Path(ygojson) / "sets.json")
    raw = {card["id"]: card for card in read(Path(ygojson) / "cards.json")}
    db = sqlite3.connect(ROOT / "runtime/expansions/cards.cdb")
    era_path = ROOT / "assets/data/era-cards.json"
    exceptions_path = ROOT / "assets/data/opponent-card-exceptions.json"
    packs_path = ROOT / "assets/data/packs.json"
    era, exceptions, packs = read(era_path), read(exceptions_path), read(packs_path)
    have = {card["id"] for card in era}
    for row in BOOSTERS:
        rarities = checklist(sets, raw, db, row["name"])
        source = "Original set printings; YGOJSON"
        if row["extra"]:
            set_name, wanted = row["extra"]
            names = dict(db.execute("select id,name from texts"))
            for cid, labels in checklist(sets, raw, db, set_name).items():
                if names[cid] in wanted:
                    rarities.setdefault(cid, labels)
            source += f", with the Synchro cards of {set_name}"
        for cid, labels in rarities.items():
            if cid not in have:
                card = card_row(db, cid, row["date"], labels, row["name"])
                era.append(card)
                exceptions.append(card)
                have.add(cid)
        if not any(pack["id"] == row["id"] for pack in packs):
            packs.append(booster(row, rarities, source))
        print(row["id"], len(rarities), "cards")
    write(era_path, era, indent=2)
    write(exceptions_path, exceptions, indent=2)
    write(packs_path, packs, indent=2)
    add_translations([card["id"] for card in era if card.get("era") == ERA], locales)


def download_art():
    """Each missing card, token and booster picture, once, one at a time."""
    cards = [c["id"] for c in read(ROOT / "assets/data/era-cards.json")]
    tokens = [t["id"] for t in read(ROOT / "assets/data/tokens.json")]
    wanted = [("cards", cid, ROOT / f"assets/img/cards/{cid}.jpg") for cid in cards]
    wanted += [("cards", cid, ROOT / f"assets/img/cards/{cid}.jpg") for cid in tokens]
    wanted += [
        ("sets", row["code"], ROOT / f"assets/img/packs/{row['id']}.jpg")
        for row in BOOSTERS
    ]
    for kind, name, target in wanted:
        if target.exists():
            continue
        request = urllib.request.Request(
            ART_URL.format(kind=kind, name=name),
            headers={"User-Agent": "card-art-cache/1.0"},
        )
        target.write_bytes(urllib.request.urlopen(request, timeout=30).read())
        print("picture", target.name)
        time.sleep(ART_PAUSE)


if __name__ == "__main__":
    if sys.argv[1:] == ["--art"]:
        download_art()
    else:
        main(*sys.argv[1:3])
