"""The whole crypto chip from straight above, for its page. Same colours as layout.py.

uv run --with gdstk --with pillow scripts/blender/layout_map.py tinytapeout.gds public/media
"""

import sys
from pathlib import Path

import gdstk
from PIL import Image, ImageDraw

SCALE = 8  # pixels per micrometre, before shrinking
SHRINK = 4
PAPER = "#15181f"
# Sky130's GDS layer and datatype numbers, bottom first
LAYERS = (
    ((66, 20), "#d8453b", 255),
    ((67, 20), "#7d5bd6", 170),
    ((68, 20), "#2f7bff", 200),
    ((69, 20), "#ff5fa2", 200),
    ((70, 20), "#21c7b5", 210),
    ((71, 20), "#ffb52e", 235),
)

source, out = sys.argv[1:]
cell = max(gdstk.read_gds(source).top_level(), key=lambda c: len(c.references))
(left, bottom), (right, top) = cell.bounding_box()
size = (round((right - left) * SCALE), round((top - bottom) * SCALE))
picture = Image.new("RGB", size, PAPER)
for (layer, datatype), colour, strength in LAYERS:
    mask = Image.new("L", size)
    draw = ImageDraw.Draw(mask)
    for polygon in cell.get_polygons(depth=None, layer=layer, datatype=datatype):
        draw.polygon(
            [((x - left) * SCALE, (top - y) * SCALE) for x, y in polygon.points], fill=strength
        )
    picture.paste(colour, mask=mask)
picture = picture.resize((size[0] // SHRINK, size[1] // SHRINK), Image.Resampling.LANCZOS)
picture.save(Path(out) / "crypto-die.webp", quality=80, method=6)
print(picture.size)
