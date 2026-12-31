"""Smooths the cut-out edges of opponent portraits that have no soft edge pixels.

Such portraits show stair-stepped outlines and a rim of their old background. The tool trims that rim, enlarges small
pictures and gives the outline a soft edge. Portraits that already have a soft edge are left alone, so it is safe to
run again. Run from the project root: python tools/smooth_portrait_edges.py [--check]
"""

import sys
from pathlib import Path

from PIL import Image, ImageFilter

PORTRAITS = Path("assets/img/opponents")
CLEAR_ALPHA = 8
SOLID_ALPHA = 248
MIN_CLEAR_SHARE = 0.02
# A soft outline is a line, so its share of the picture shrinks as the picture grows: this is divided by the longest side.
MAX_HARD_EDGE_SHARE_BY_SIDE = 0.8
SMALL_SIDE = 400
ENLARGE = 2
# Alpha below LOW is dropped and above HIGH is solid; a range above the middle pulls the outline inwards.
EDGE_LOW = 118
EDGE_HIGH = 226


def has_hard_edge(image: Image.Image) -> bool:
    """Whether the picture is a cut-out whose outline has almost no half-transparent pixels."""
    counts = image.getchannel("A").histogram()
    total = image.width * image.height
    clear = sum(counts[:CLEAR_ALPHA]) / total
    soft = sum(counts[CLEAR_ALPHA:SOLID_ALPHA]) / total
    return clear >= MIN_CLEAR_SHARE and soft < MAX_HARD_EDGE_SHARE_BY_SIDE / max(
        image.size
    )


def spread_colours(image: Image.Image, steps: int = 4) -> Image.Image:
    """Fills the clear area beside the outline with nearby colours, so resizing mixes in no black."""
    filled = image.copy()
    for _ in range(steps):
        premultiplied = filled.convert("RGBa").filter(ImageFilter.BoxBlur(1))
        blurred = premultiplied.convert("RGBA")
        blurred.putalpha(blurred.getchannel("A").point(lambda a: 255 if a else 0))
        blurred.alpha_composite(filled)
        filled = blurred
    return filled.convert("RGB")


def smooth(image: Image.Image) -> Image.Image:
    """The portrait with a soft outline, enlarged when it is small."""
    scale = ENLARGE if max(image.size) < SMALL_SIDE else 1
    size = (image.width * scale, image.height * scale)
    colours = spread_colours(image).resize(size, Image.Resampling.LANCZOS)
    alpha = image.getchannel("A").resize(size, Image.Resampling.BICUBIC)
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.9 * scale))
    span = EDGE_HIGH - EDGE_LOW
    alpha = alpha.point(lambda a: max(0, min(255, (a - EDGE_LOW) * 255 // span)))
    colours.putalpha(alpha)
    return colours


def main() -> int:
    check_only = "--check" in sys.argv
    found = 0
    for path in sorted(PORTRAITS.glob("*.png")):
        image = Image.open(path).convert("RGBA")
        if not has_hard_edge(image):
            continue
        found += 1
        print(path.name)
        if not check_only:
            smooth(image).save(path, optimize=True)
    print(f"{found} portraits with a hard edge")
    return 1 if check_only and found else 0


if __name__ == "__main__":
    sys.exit(main())
