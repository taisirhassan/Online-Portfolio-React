"""Cuts the part of the crypto chip's GDS that layout.py shows: merged outlines per layer, as JSON."""

import json
import sys

import gdstk

LEFT, BOTTOM, WIDTH, HEIGHT = 285, 75, 84, 60  # micrometres
# Sky130's GDS layer and datatype numbers
LAYERS = {
    "diff": (65, 20),
    "poly": (66, 20),
    "contact": (66, 44),
    "li": (67, 20),
    "mcon": (67, 44),
    "met1": (68, 20),
    "via1": (68, 44),
    "met2": (69, 20),
    "via2": (69, 44),
    "met3": (70, 20),
    "via3": (70, 44),
    "met4": (71, 20),
}

source, out = sys.argv[1:]
cell = max(gdstk.read_gds(source).top_level(), key=lambda c: len(c.references))
window = gdstk.rectangle((LEFT, BOTTOM), (LEFT + WIDTH, BOTTOM + HEIGHT))


def inside(polygon):
    (x0, y0), (x1, y1) = polygon.bounding_box()
    return x0 < LEFT + WIDTH and x1 > LEFT and y0 < BOTTOM + HEIGHT and y1 > BOTTOM


shapes = {}
for name, (layer, datatype) in LAYERS.items():
    found = [p for p in cell.get_polygons(depth=None, layer=layer, datatype=datatype) if inside(p)]
    cut = gdstk.boolean(found, window, "and", precision=1e-3)
    shapes[name] = [
        [
            (round(x - LEFT - WIDTH / 2, 4), round(y - BOTTOM - HEIGHT / 2, 4))
            for x, y in polygon.points
        ]
        for polygon in gdstk.boolean(cut, [], "or", precision=1e-3)
    ]
with open(out, "w") as file:
    json.dump(shapes, file)
