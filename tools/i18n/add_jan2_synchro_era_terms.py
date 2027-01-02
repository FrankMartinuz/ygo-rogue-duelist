"""The Synchro era (added 2027-01-02) in the 12 game languages: its relics, shadow relic halves, fused relics, boss curses
(game/relics/synchro_relics.py), the Free Gear button, Astra Voss's texts and the pack descriptions. Translations in
jan2_synchro_era_terms.json ({lang: {English: text}}). Never overwrites an existing translation. Pass a folder to write
into another copy of data/i18n.
"""

import json
import runpy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
runpy.run_path(str(ROOT / "tools/safe_write.py"))["install"]()
LANGS = ["ar", "de", "es", "fr", "id", "it", "ja", "ko", "pt", "tr", "zh", "zh-tw"]
TERMS = json.loads(
    Path(__file__).with_name("jan2_synchro_era_terms.json").read_text(encoding="utf-8")
)
# These catalog groups hold more than relic text; every other string is a relic's.
CURSE_WORDS = ("Head to Head", "Handbrake", "opponent controls gain", "You can only")
CHARACTER = {"First Gear", "Synchro / Warrior"}


def group(en):
    """The catalog group of one string."""
    if en in CHARACTER:
        return "character"
    if en.startswith("**") or en in {"Synchro cards", "Tuner Monster"}:
        return "ui"
    return "curse" if any(w in en for w in CURSE_WORDS) else "relic"


def main(base=ROOT / "assets/data/i18n"):
    base = Path(base)
    keys = list(TERMS["de"])
    for lang in LANGS:
        assert set(TERMS[lang]) == set(keys), lang
        path = base / f"ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf-8-sig"))
        added = {en: local for en, local in TERMS[lang].items() if en not in table}
        if added:
            table.update(added)
            path.write_text(
                json.dumps(table, ensure_ascii=False, indent=1) + "\n",
                encoding="utf8",
                newline="\n",
            )
    path = base / "catalog.json"
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    have = {(r["group"], r["en"]) for r in rows}
    new = [
        {
            "group": group(en),
            "en": en,
            "kind": "pattern" if "{0}" in en else "exact",
            "ctx": "Synchro era (synchro_relics)",
        }
        for en in keys
        if (group(en), en) not in have
    ]
    if new:
        path.write_text(
            json.dumps(rows + new, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )


if __name__ == "__main__":
    main(*sys.argv[1:])
