"""Build the installable web edition without changing native Android/desktop files.

Usage: python tools/build_pwa.py --output <directory> [--bundle-artwork] [--site https://...]
Run tools/build_android.py --sync-only first when campaign/assets have changed.

Copies the shipped files of android/web (mobile_bundle + package_assets) to an empty folder, splits the card scripts,
patches engine.js and mobile.js for the web (the snippets patch_engine/patch_mobile search for must stay in those
files), adds the tools/pwa files, icons, manifest and headers, writes the offline service worker as sw.js, then
<directory>.zip and <directory>-build.json. --bundle-artwork makes the itch.io build: pictures packed into a few
bundles and patch notes into one file, to stay under itch.io's 1,000-file limit.
"""

import argparse
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

import safe_write
from PIL import Image

safe_write.install()


def patch(pattern, replacement, text, what, count=1):
    """text with every match of pattern replaced; fails the build unless there are exactly count matches.

    The client is formatted with Prettier (npm run js:fix), so the patterns below accept either quote and any
    whitespace instead of one exact spelling: a patch that silently matched nothing would ship an unpatched build.
    """
    text, n = re.subn(pattern, lambda m: replacement, text)
    assert n == count, f"{what}: expected {count} match(es), found {n}"
    return text


SAVE_KEY = r"""["']shadow-run-mobile["']"""


def route_saves_through_web_storage(text):
    """mobile.js with every web save and load sent through webStorage (pwa-storage.js)."""
    # Every save and load must go through webStorage (IndexedDB). v0.2.44 shipped a persist() reworded to
    # "else try{localStorage.setItem(...)}catch{...}", which the old single pattern missed, so web saves went to
    # localStorage while loads read IndexedDB (progress lost on reload, Discord 2026-11-25). Fail the build instead.
    # Dec 8: persist() frees room in localStorage before a big save (storeWithRoom); the web build still saves to IndexedDB.
    text = patch(
        r"else\s*try\s*\{\s*(?:storeWithRoom\(\s*localStorage\s*,|localStorage\.setItem\()\s*"
        + SAVE_KEY
        + r"\s*,\s*data\s*\)\s*;?\s*\}\s*catch\s*\{\s*throw\s+Error\(\s*SAVE_FAILED\s*\)\s*;?\s*\}",
        "else await webStorage.saveGame(data);",
        text,
        "persist() web save",
    )
    text = patch(
        r"else\s+localStorage\.setItem\(\s*" + SAVE_KEY + r"\s*,\s*data\s*\)",
        "else await webStorage.saveGame(data)",
        text,
        "recovered progress web save",
    )
    text = patch(
        r"localStorage\.getItem\(\s*" + SAVE_KEY + r"\s*\)\s*\|\|\s*[\"']\{\}[\"']",
        "await webStorage.load()",
        text,
        "web save loads",
        count=2,
    )
    assert not re.search(
        SAVE_KEY, text
    ), "mobile.js still reads or writes the web save outside webStorage"
    return text


def edition(root):
    """The EDITION values of android/web/src/core/edition.js."""
    text = (root / "android/web/src/core/edition.js").read_text(encoding="utf8")
    body = re.search(r"export const EDITION = \{(.*?)\n\};", text, re.S).group(1)
    return {
        name: json.loads(value)
        for name, value in re.findall(r'(\w+):\s*("(?:[^"\\]|\\.)*")', body)
    }


def stamp_edition(root, out, public):
    """Tells the client whether this build is for the open site and which commit it was made from."""
    commit = subprocess.run(
        ["git", "rev-parse", "HEAD"], cwd=root, capture_output=True, text=True
    ).stdout.strip()
    target = out / "src/core/edition.js"
    target.write_text(
        patch(
            r"export const BUILD = \{[^}]*\};",
            "export const BUILD = "
            + json.dumps(dict(open=public, commit=commit))
            + ";",
            target.read_text(encoding="utf8"),
            "edition.js BUILD",
        ),
        encoding="utf8",
    )


def point_at_site(out, site):
    """Sends the online calls of the build in `out` to the servers under `site`/online/ (hosting/gate.mjs)."""
    site = site.rstrip("/")
    assert re.fullmatch(r"https?://[\w.:-]+", site), f"Not a site address: {site}"
    rooms, replays, stats = (
        f"{site}/online/{name}" for name in ("rooms", "replays", "stats")
    )
    (out / "multiplayer-config.json").write_text(
        json.dumps(dict(signalingUrl=rooms, replaysUrl=replays, statsUrl=stats)),
        encoding="utf8",
    )
    servers = out / "src/generated/official-build.js"
    servers.write_text(
        patch(
            r"export const servers=\{[^}]*\};",
            "export const servers="
            + json.dumps(dict(rooms=rooms, replays=replays, stats=stats))
            + ";",
            servers.read_text(encoding="utf8"),
            "official-build.js servers",
        ),
        encoding="utf8",
    )
    page = out / "index.html"
    socket = re.sub("^http", "ws", site)
    text = patch(
        r"(?<=connect-src 'self' blob:)[^;\"]*?(?= https://api\.github\.com)",
        f" {site} {socket}",
        page.read_text(encoding="utf8"),
        "index.html connect-src",
    )
    # A browser asks for the manifest without cookies unless told otherwise, and the site answers nothing without one.
    text = patch(
        r'<link rel="manifest"',
        '<link rel="manifest" crossorigin="use-credentials"',
        text,
        "index.html manifest",
    )
    page.write_text(text, encoding="utf8")


def build(root, out, templates, bundle_artwork=False, site=None, public=False):
    """Builds the web edition of `root` into the empty folder `out`; `templates` is tools/pwa."""
    sys.path.insert(0, str(root / "tools"))
    from mobile_bundle import web_files
    from package_assets import EXTRA_DIR, packaged_files

    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()):
        raise SystemExit(
            "Output directory must be empty; choose a new build directory."
        )
    web = root / "android/web"
    names = edition(root)
    scripts = None
    # WebP images, only the card scripts/data a duel can reach, no unused textures (tools/package_assets.py).
    for relative, source in packaged_files(web, list(web_files(web))):
        if relative.as_posix() == "scripts.json":
            scripts = json.loads(source)
            continue
        target = out / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(source, bytes):
            target.write_bytes(source)
        else:
            shutil.copy2(source, target)
    # Card scripts in JSON files of at most 8 MB each (patch_engine makes engine.js fetch them all).
    chunks = []
    chunk = {}
    size = 0
    for name, script in scripts.items():
        cost = len(json.dumps({name: script}, ensure_ascii=False).encode())
        if chunk and size + cost > 8 * 1024 * 1024:
            chunks.append(chunk)
            chunk = {}
            size = 0
        chunk[name] = script
        size += cost
    if chunk:
        chunks.append(chunk)
    paths = []
    for i, chunk in enumerate(chunks):
        name = f"scripts-{i}.json"
        paths.append(name)
        (out / name).write_text(json.dumps(chunk, ensure_ascii=False), encoding="utf8")
    engine = out / "src/engine/engine.js"
    text = engine.read_text(encoding="utf8")
    text = patch(
        r"""fetch\(\s*["']scripts\.json["']\s*\)\.then\(\s*\(?(\w+)\)?\s*=>\s*\1\.json\(\)\s*\)""",
        "Promise.all("
        + json.dumps(paths)
        + '.map(url=>fetch(url).then(r=>{if(!r.ok)throw Error("Could not load card scripts");return r.json()}))).then(parts=>Object.assign({},...parts))',
        text,
        "engine.js card scripts fetch",
    )
    engine.write_text(text, encoding="utf8")
    for name in ["pwa-storage.js", "pwa.js", "pwa.css"]:
        shutil.copy2(templates / name, out / name)
    mobile = out / "mobile.js"
    text = mobile.read_text(encoding="utf8")
    text = "import {webStorage} from './pwa-storage.js';\n" + text
    text = route_saves_through_web_storage(text)
    text = text.replace(
        "Updating the app keeps your save.",
        "Web updates keep your saves. Export a backup before clearing browser data.",
    )
    text = patch(
        r"""(?=deskRow\(\{\s*icon:\s*["']credits["'])""",
        'deskRow({icon:"update",title:"Download the app",action:"web-app"})+',
        text,
        "Settings › About rows",
    )
    # Over the menu's scene, where styles/mobile/_57-title-menu.scss places it.
    text = patch(
        r"""(?=<div class="title-side">)""",
        '<button class="web-install-menu" data-web-install>Download the app</button>',
        text,
        "main menu install button",
    )
    text = text.replace(
        "esc(e.message)",
        "esc(e.message||'Storage or game files could not be loaded. Check browser storage permissions and available space.')",
    )
    text = text.replace(
        '<button id="retry-startup">Retry loading</button>',
        '<button id="retry-startup">Retry loading</button><button data-web-install>Save backups and offline settings</button>',
    )
    mobile.write_text(text, encoding="utf8")
    # The installed app's own icon, drawn in tools/pwa/icon.svg; the game's artwork keeps its files.
    with Image.open(templates / "icon.png") as source:
        drawing = source.convert("RGB")
    for size in [180, 192, 512]:
        drawing.resize((size, size), Image.Resampling.LANCZOS).save(
            out / f"icon-{size}.png"
        )
    # Android cuts a maskable icon to its own shape: the drawing stays inside the middle 80%.
    masked = Image.new("RGB", (512, 512), drawing.getpixel((0, 0)))
    masked.paste(drawing.resize((400, 400), Image.Resampling.LANCZOS), (56, 56))
    masked.save(out / "icon-maskable-512.png")
    manifest = dict(
        id="./",
        name=names["name"],
        short_name=names["shortName"],
        start_url="./",
        scope="./",
        display="standalone",
        background_color="#1c1e2b",
        theme_color="#1c1e2b",
        orientation="any",
        icons=[
            dict(src=f"icon-{s}.png", sizes=f"{s}x{s}", type="image/png", purpose="any")
            for s in [192, 512]
        ]
        + [
            dict(
                src="icon-maskable-512.png",
                sizes="512x512",
                type="image/png",
                purpose="maskable",
            )
        ],
    )
    (out / "manifest.webmanifest").write_text(
        json.dumps(manifest, indent=2), encoding="utf8"
    )
    page = out / "index.html"
    text = (
        patch(
            r'<link rel="icon" href="textures/AppIcon\.png" />',
            '<link rel="icon" href="icon-192.png" />',
            page.read_text(encoding="utf8"),
            "index.html icon",
        )
        .replace(
            "</head>",
            '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><meta name="theme-color" content="#1c1e2b"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="%s"><link rel="stylesheet" href="pwa.css"></head>'
            % html.escape(names["shortName"]),
        )
        .replace("</body>", '<script type="module" src="pwa.js"></script></body>')
    )
    page.write_text(text, encoding="utf8")
    text = patch(
        r"<title>[^<]*</title>",
        f"<title>{html.escape(names['name'])}</title>",
        text,
        "index.html title",
    )
    page.write_text(text, encoding="utf8")
    stamp_edition(root, out, public)
    if site:
        point_at_site(out, site)
    (out / "_headers").write_text(
        "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n"
        # An open site sends its files without hosting/gate.mjs, which refuses frames on a private one.
        + ("  X-Frame-Options: DENY\n" if site else "")
        + "/sw.js\n  Cache-Control: no-cache\n/live-version.json\n  Cache-Control: no-store\n/index.html\n  Cache-Control: no-cache\n/manifest.webmanifest\n  Content-Type: application/manifest+json\n/*.wasm\n  Content-Type: application/wasm\n/*.mjs\n  Content-Type: text/javascript\n",
        encoding="utf8",
    )
    entries = {}
    packs = {}
    if bundle_artwork:
        from web_artwork_bundles import pack_artwork

        entries, packs = pack_artwork(out, templates)
        # itch.io counts files and folders (limit 1,000) and every release adds 10 patch-notes sheets plus a folder: pack them
        # into patch-notes/sheets.json, which patch-notes.js reads when index.json says bundled (user, 2026-12-08).
        notes = out / "patch-notes"
        index = json.loads((notes / "index.json").read_text(encoding="utf8"))
        sheets = {}
        for entry in index["versions"]:
            for lang in entry["languages"]:
                sheets[f"{entry['version']}/{lang}"] = (
                    notes / entry["version"] / f"{lang}.html"
                ).read_text(encoding="utf8")
        leftovers = [
            p
            for p in notes.rglob("*")
            if p.is_file()
            and p.name != "index.json"
            and p.relative_to(notes).as_posix().removesuffix(".html") not in sheets
        ]
        assert (
            not leftovers
        ), f"patch-notes files the sheet bundle would drop: {leftovers[:5]}"
        for entry in index["versions"]:
            shutil.rmtree(notes / entry["version"])
        index["bundled"] = True
        (notes / "index.json").write_text(json.dumps(index), encoding="utf8")
        (notes / "sheets.json").write_text(
            json.dumps(sheets, ensure_ascii=False, separators=(",", ":")),
            encoding="utf8",
        )
    else:
        # Hosted builds compare with the live version before booting (web-boot.js). Each itch upload has its own URL.
        text, n = re.subn(
            r'<script type="module" src="mobile\.js(?:\?[^"]*)?"></script>\s*<script type="module" src="pwa\.js"></script>',
            '<script type="module" src="web-boot.js"></script>',
            page.read_text(encoding="utf8"),
        )
        assert n == 1, "Expected one mobile.js + pwa.js entrypoint pair"
        page.write_text(text, encoding="utf8")
        shutil.copy2(templates / "web-boot.js", out / "web-boot.js")
        # Never stored by the offline worker, so it always reflects the deployment.
        (out / "live-version.json").write_text(
            json.dumps(
                dict(version=(root / "VERSION").read_text(encoding="utf8").strip())
            ),
            encoding="utf8",
        )
    # Last, when every patch above is in: the modules become a few files (src/ goes away).
    from client_bundle import bundle

    bundle(out)
    # Mods' EDOPro cards (package_assets.EXTRA_DIR) are fetched only by mods that add such cards: the offline copy leaves
    # them out, so it stays the size of the game itself.
    online_only = lambda rel: rel.startswith(EXTRA_DIR + "/")
    (out / "offline-size.json").write_text(
        json.dumps(
            dict(
                bytes=sum(
                    p.stat().st_size
                    for p in out.rglob("*")
                    if p.is_file() and not online_only(p.relative_to(out).as_posix())
                )
            )
        ),
        encoding="utf8",
    )
    worker = templates / ("bundle-sw.js" if bundle_artwork else "pwa-sw.js")
    files = sorted(
        p.relative_to(out).as_posix()
        for p in out.rglob("*")
        if p.is_file()
        and p.name not in ("_headers", "live-version.json")
        and not online_only(p.relative_to(out).as_posix())
    )
    # Per-file content hashes let the offline worker keep one shared copy and download only changed files.
    digest = hashlib.sha256()
    hashes = {}
    for name in files:
        data = (out / name).read_bytes()
        digest.update(name.encode())
        digest.update(data)
        hashes[name] = hashlib.sha256(data).hexdigest()[:16]
    digest.update(worker.read_bytes())
    digest.update(json.dumps(entries, sort_keys=True).encode())
    version = digest.hexdigest()[:16]
    if bundle_artwork:
        boot = out / "bundle-boot.js"
        boot.write_text(
            boot.read_text(encoding="utf8").replace("__BUNDLE_VERSION__", version),
            encoding="utf8",
        )
    # The worker gets this build's version, file list, file hashes and artwork index in place of its placeholders.
    sw = (
        worker.read_text(encoding="utf8")
        .replace("__VERSION__", json.dumps(version))
        .replace("__FILES__", json.dumps(files))
        .replace("__HASHES__", json.dumps(hashes, separators=(",", ":")))
        .replace("__ARTWORK__", json.dumps(entries, separators=(",", ":")))
        .replace("__PACKS__", json.dumps(packs))
    )
    (out / "sw.js").write_text(sw, encoding="utf8")
    # itch.io refuses a ZIP with 1,000 or more entries and counts folders too (v0.2.54: 956 files + 52 folders = 1,008).
    every = [p.relative_to(out).as_posix() for p in out.rglob("*") if p.is_file()]
    folders = {
        p.as_posix() for f in every for p in Path(f).parents if p.as_posix() != "."
    }
    assert len(every) + len(folders) < (990 if bundle_artwork else 20000), (
        len(every),
        len(folders),
    )
    assert all(
        p.stat().st_size <= 25 * 1024 * 1024 for p in out.rglob("*") if p.is_file()
    )
    report = dict(
        version=version,
        artworkImages=len(entries),
        artworkBundles=len(packs),
        files=len(files),
        bytes=sum(p.stat().st_size for p in out.rglob("*") if p.is_file()),
        scriptChunks=len(chunks),
        scriptCount=len(scripts),
    )
    (out.parent / (out.name + "-build.json")).write_text(json.dumps(report, indent=2))
    with zipfile.ZipFile(
        out.parent / (out.name + ".zip"), "w", zipfile.ZIP_DEFLATED, compresslevel=6
    ) as archive:
        for p in out.rglob("*"):
            if p.is_file():
                archive.write(p, p.relative_to(out).as_posix())
    print(json.dumps(report, indent=2), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--root", type=Path, default=Path(__file__).resolve().parents[1]
    )
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--templates", type=Path, default=Path(__file__).parent / "pwa")
    parser.add_argument(
        "--bundle-artwork",
        action="store_true",
        help="Lossless artwork bundles for itch.io (under 1000 files)",
    )
    parser.add_argument(
        "--site",
        help="Address of a private copy that also serves the online servers (tools/publish_private.mjs)",
    )
    parser.add_argument(
        "--open",
        action="store_true",
        help="With --site: for everyone, without a password (tools/publish_private.mjs --open)",
    )
    args = parser.parse_args()
    build(
        args.root,
        args.output,
        args.templates,
        args.bundle_artwork,
        args.site,
        args.open,
    )
