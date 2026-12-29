"""Models every 3D object on the site, then writes a still and a GLB for each.

    pnpm models              # everything
    pnpm models car rocket   # just these
    OUT=/tmp/x pnpm models   # somewhere other than public/
    SAMPLES=16 pnpm models   # a quick, grainy draft

Stills (public/renders/*.webp) are Cycles renders with a transparent background and a soft contact
shadow. GLBs (public/models/*.glb) are the same meshes and materials for the interactive viewer.

Conventions: Z is up, the ground is z=0, and the front of a model faces -Y. Every model fits a box
about 2.2 wide and 2 tall, and every still uses the same camera, so the ground line sits at the same
height in every image and the objects can be lined up next to each other on the page. The viewer
(src/components/work/ModelViewer.tsx) uses the same camera.
"""

import math
import os
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import car_astra
import cybercab
from kit import (
    TAU,
    activate,
    box,
    brass,
    cut,
    disc,
    glass,
    graphite,
    joint,
    joints,
    lathe,
    mat,
    place,
    prism,
    rounded_rect,
    steel,
    white,
)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.environ.get("OUT", os.path.join(ROOT, "public"))
RENDERS = os.path.join(OUT, "renders")
MODELS = os.path.join(OUT, "models")

SIZE = 960
SMALL = 480
SAMPLES = int(os.environ.get("SAMPLES", "160"))
FPS = 30
CAMERA_POS = Vector((0, -8.6, 2.35))
CAMERA_TARGET = Vector((0, 0, 0.92))
CAMERA_FOV = 18.5

# ---------------------------------------------------------------- models


def car():
    """The Tesla sedan."""
    return car_astra.car()


def satellite():
    """Telesat. A communications satellite: gold bus, two solar wings, one dish. The wings fold up
    accordion-style, the way they ride to orbit, and open out again."""
    foil = mat("foil", "#e2a93b", metal=1, rough=0.32)
    cell = mat("solar cell", "#1d3f9e", metal=0.55, rough=0.22, coat=0.6)

    box((0.46, 0.46, 0.60), foil, r=0.03)
    box((0.36, 0.03, 0.22), white(), (0, -0.235, 0.14), r=0.01)
    box((0.03, 0.34, 0.44), steel(), (-0.235, 0, 0), r=0.008)
    box((0.03, 0.34, 0.44), steel(), (0.235, 0, 0), r=0.008)
    for side, wing in ((-1, "left wing"), (1, "right wing")):
        disc(0.022, 0.18, steel(), (side * 0.31, 0, 0), (0, 90, 0), r=0.004, steps=24)
        for p in range(2):
            cx = side * (0.60 + p * 0.415)
            panel = [box((0.40, 0.022, 0.60), steel(), (cx, 0, 0), r=0.008)]
            for i in range(3):
                for j in range(5):
                    at = (cx + (i - 1) * 0.126, -0.012, (j - 2) * 0.115)
                    panel.append(box((0.117, 0.014, 0.106), cell, at, r=0.004, segments=1))
            fold = side * (158 if p else -79)
            joint(
                f"{wing} {p + 1}",
                panel,
                [(0, {}), (1.2, {"turn": fold}), (1.6, {"turn": fold}), (3.2, {})],
                pivot=(side * (0.3925 + p * 0.415), 0, 0),
                parent=f"{wing} 1" if p else None,
            )

    # Dish: a thin bowl with a feed horn on three struts
    bowl = [(0.0, 0.0), (0.09, 0.009), (0.17, 0.036), (0.24, 0.075), (0.255, 0.082)]
    back = [(r, z - 0.016) for r, z in reversed(bowl)]
    dish = [lathe(bowl + back, white(), smooth=60, steps=56)]
    dish.append(disc(0.03, 0.05, graphite(), (0, 0, 0.21), r=0.008, steps=32))
    for k in range(3):
        a = k / 3 * TAU
        foot = Vector((0.20 * math.cos(a), 0.20 * math.sin(a), 0.055))
        head = Vector((0, 0, 0.21))
        strut = disc(0.006, (head - foot).length, steel(), r=0.001, steps=10)
        turn = (head - foot).to_track_quat("Z", "Y").to_matrix().to_4x4()
        strut.data.transform(Matrix.Translation((head + foot) / 2) @ turn)
        dish.append(strut)
    for part in dish:
        place(part, rot=(48, 0, 0))
        place(part, (0, -0.16, -0.47))
    joint(
        "dish",
        dish,
        [(0, {}), (1.2, {"turn": -40}), (2.4, {"turn": -40}), (3.2, {"turn": 24}), (4.0, {})],
        pivot=(0, -0.16, -0.47),
        axis=(0, 0, 1),
    )
    disc(0.02, 0.2, graphite(), (0, -0.09, -0.38), (-30, 0, 0), r=0.004, steps=20)
    disc(0.012, 0.26, steel(), (0.13, 0, 0.42), r=0.003, steps=16)
    disc(0.03, 0.03, white(), (0.13, 0, 0.55), r=0.01, steps=24)
    return dict(yaw=24, tilt=(8, -13), lift=1.06, scale=1.0)


def rocket():
    """Waterloo Rocketry. A sounding rocket on its launch rail. It flies off the top of the frame,
    then the next one is lowered onto the rail."""
    gold = mat("waterloo gold", "#ffc629", rough=0.36, coat=0.4)
    r = 0.175
    base = 0.25
    top = 1.44
    lathe([(0, base), (r, base), (r, top), (0, top)], white())
    nose = [
        (r * math.sqrt(max(0.0, 1 - t**1.9)), top + 0.56 * t) for t in [i / 24 for i in range(25)]
    ]
    lathe([(0, top), *nose[:-1], (0, top + 0.56)], graphite(), smooth=50)
    lathe([(r + 0.004, 1.00), (r + 0.004, 1.14)], gold)
    lathe([(r + 0.004, 1.165), (r + 0.004, 1.185)], graphite())
    lathe([(r + 0.004, 1.425), (r + 0.004, 1.445)], steel())
    lathe([(r + 0.004, 0.70), (r + 0.004, 0.708)], steel())
    nozzle = [(0.075, base), (0.07, 0.22), (0.115, 0.11), (0.105, 0.11), (0.06, 0.22), (0, 0.23)]
    lathe(nozzle, mat("nozzle", "#4a4d52", metal=1, rough=0.35))
    fin = [(0, 0.67), (0, 0.27), (0.10, 0.15), (0.30, 0.05), (0.30, 0.25)]
    for k in range(4):
        blade = prism(fin, 0.028, gold, (r - 0.012, 0, 0), r=0.009, segments=2)
        place(blade, rot=(0, 0, 45 + 90 * k))
    disc(0.034, 0.02, graphite(), (0, -r, 1.31), (90, 0, 0), r=0.006, steps=32)  # camera window
    for z in (0.5, 1.3):  # rail buttons
        disc(0.016, 0.06, steel(), (r + 0.02, 0, z), (0, 90, 0), r=0.004, steps=20)
    fly = [
        (0, {}),
        (0.35, {}),
        (0.7, {"move": (0, 0, 0.25)}),
        (1.5, {"move": (0, 0, 3.4)}),
        (2.1, {"move": (0, 0, 3.4)}),
        (4.2, {}),
    ]
    joint("rocket", [o for o in bpy.context.scene.objects if o.type == "MESH"], fly)

    # Exhaust: hidden at rest, a hot core inside a longer orange plume
    def plume(radius, length, color, glow):
        shape = [(0, 0), (radius * 0.8, 0), (radius, -0.12 * length)]
        shape += [(radius * (1 - t) ** 0.8, -length * (0.12 + 0.88 * t)) for t in (0.3, 0.6, 0.85)]
        return lathe([*shape, (0, -length)], mat(color, color, glow=glow), (0, 0, 0.14), smooth=60)

    joint(
        "exhaust",
        [plume(0.10, 0.75, "#ff6a00", 1.1), plume(0.062, 0.85, "#ffe9a8", 1.4)],
        [
            (0, {"size": 0}),
            (0.1, {"size": 0}),
            (0.35, {"size": 0.12}),  # short until there's room under it
            (0.7, {"size": 0.35}),
            (0.9, {"size": 1.1}),
            (1.05, {"size": 0.95}),
            (1.2, {"size": 1.15}),
            (1.5, {"size": 1}),
            (1.6, {"size": 0}),
        ],
        pivot=(0, 0, 0.14),
        parent="rocket",
    )

    # Pad and launch rail
    disc(0.46, 0.05, graphite(), (0, 0, 0.025), r=0.014)
    for y in (-0.05, 0.05):
        box((0.05, 0.03, 1.72), steel(), (0.27, y, 0.91), r=0.006)
    for k in range(9):
        box((0.03, 0.13, 0.02), steel(), (0.285, 0, 0.16 + k * 0.18), r=0.004)
    return dict(yaw=22, scale=1.0)


def vault():
    """BitGo. A safe, for the offline vault that signs without a network. The wheel spins and the
    door swings open on what it's guarding."""
    enamel = mat("enamel", "#1a52d8", rough=0.3, coat=0.9, metal=0.1)
    dark = mat("enamel dark", "#10307f", rough=0.38, coat=0.5)
    lining = mat("lining", "#aeb6c4", rough=0.5)
    coin = mat("coin", "#f3b73b", metal=1, rough=0.24)

    shell = box((1.24, 1.0, 1.30), enamel, (0, 0, 0.75), r=0.07, segments=5)
    cut(shell, box((0.98, 1.0, 1.04), dark, (0, -0.14, 0.75), r=0))
    # The room inside, a thin-walled tray set into the opening
    for size, at in (
        ((0.98, 0.02, 1.04), (0, 0.35, 0.75)),
        ((0.02, 0.82, 1.04), (-0.48, -0.05, 0.75)),
        ((0.02, 0.82, 1.04), (0.48, -0.05, 0.75)),
        ((0.98, 0.82, 0.02), (0, -0.05, 0.24)),
        ((0.98, 0.82, 0.02), (0, -0.05, 1.26)),
        ((0.96, 0.62, 0.025), (0, 0.04, 0.78)),
    ):
        box(size, lining, at, r=0)
    for x, y, count in ((-0.30, 0.02, 6), (-0.09, -0.12, 9), (0.13, 0.03, 4), (0.32, -0.10, 7)):
        for k in range(count):
            wobble = 0.006 * math.sin(k * 2.4 + x * 9)
            disc(0.088, 0.026, coin, (x + wobble, y, 0.264 + k * 0.028), r=0.007, steps=40)
    for row, n in enumerate((3, 2, 1)):  # bars, stacked on the shelf
        for k in range(n):
            x = (k - (n - 1) / 2) * 0.25
            bar = [(-0.11, 0), (0.11, 0), (0.085, 0.075), (-0.085, 0.075)]
            prism(bar, 0.36, coin, (x, 0.0, 0.795 + row * 0.077), r=0.01, segments=2)
    for x in (-0.44, 0.44):
        for y in (-0.33, 0.33):
            disc(0.075, 0.12, graphite(), (x, y, 0.06), r=0.015, steps=40)

    # The door
    door = [
        box((0.96, 0.10, 1.02), enamel, (0, -0.52, 0.75), r=0.035, segments=4),
        box((0.86, 0.05, 0.92), steel(), (0, -0.455, 0.75), r=0.015),
        disc(0.085, 0.035, steel(), (0.31, -0.575, 1.08), (90, 0, 0), r=0.01),
        disc(0.05, 0.06, graphite(), (0.31, -0.59, 1.08), (90, 0, 0), r=0.012),
        box((0.10, 0.012, 0.035), brass(), (-0.27, -0.572, 1.10), r=0.004),
    ]
    for z in (0.45, 0.75, 1.05):  # locking bolts
        door.append(disc(0.028, 0.09, brass(), (0.44, -0.46, z), (0, 90, 0), r=0.006, steps=28))
    for z in (0.42, 1.08):
        disc(0.034, 0.20, brass(), (-0.52, -0.55, z), r=0.012, steps=32)  # hinges
    joint(
        "door",
        door,
        [(0, {}), (0.7, {}), (1.9, {"turn": -128}), (2.6, {"turn": -128}), (3.8, {})],
        pivot=(-0.52, -0.55, 0.75),
    )

    # Three-spoke wheel
    hub = (0.02, -0.60, 0.75)
    wheel = [disc(0.075, 0.09, brass(), hub, (90, 0, 0), r=0.02)]
    for k in range(3):
        a = math.radians(90 + 120 * k)
        spoke = disc(0.02, 0.27, brass(), rot=(0, 0, 0), r=0.008, steps=24)
        turn = Vector((math.cos(a), 0, math.sin(a))).to_track_quat("Z", "Y").to_matrix().to_4x4()
        spoke.data.transform(
            Matrix.Translation((hub[0] + math.cos(a) * 0.135, -0.625, hub[2] + math.sin(a) * 0.135))
            @ turn
        )
        end = (hub[0] + math.cos(a) * 0.27, -0.625, hub[2] + math.sin(a) * 0.27)
        ball = [
            (0.042 * math.sin(i / 16 * math.pi), -0.042 * math.cos(i / 16 * math.pi))
            for i in range(17)
        ]
        wheel += [spoke, lathe(ball, brass(), end, steps=32)]
    joint(
        "wheel",
        wheel,
        [(0, {}), (0.8, {"turn": 240}), (3.7, {"turn": 240}), (4.4, {})],
        pivot=hub,
        axis=(0, 1, 0),
        parent="door",
    )

    # The back, seen when the model is turned: a ribbed panel
    box((1.02, 0.04, 1.08), dark, (0, 0.50, 0.75), r=0.018)
    for k in range(5):
        box((0.86, 0.05, 0.10), enamel, (0, 0.52, 0.39 + k * 0.18), r=0.02)
    return dict(yaw=30, scale=1.0, pause=2.2)


def shield():
    """Microsoft. Purview keeping sensitive data out of AI prompts: a shield in the company's four
    colours. It comes apart into its panes and locks together again."""

    def outline(scale, steps=26):
        # Right half from the top centre down to the tip, then mirrored
        p = [Vector(v) for v in ((0, 0.86), (0.30, 0.70), (0.50, 0.66), (0.70, 0.66))]
        q = [Vector(v) for v in ((0.70, 0.66), (0.74, -0.10), (0.46, -0.62), (0, -0.90))]
        half = []
        for curve in (p, q):
            for i in range(steps):
                t = i / steps
                a, b, c, d = curve
                half.append(
                    a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t**3
                )
        half.append(q[-1])
        left = [Vector((-v.x, v.y)) for v in reversed(half[1:-1])]
        return [(v.x * scale, v.y * scale) for v in half + left]

    def pane(points, sx, sz, inset):
        """The part of an outline in one quadrant, kept clear of the centre lines."""
        for axis, sign in ((0, sx), (1, sz)):
            kept = []
            for a, b in zip(points, points[1:] + points[:1]):
                da, db = a[axis] * sign - inset, b[axis] * sign - inset
                if da >= 0:
                    kept.append(a)
                if (da > 0) != (db > 0) and da != db:
                    t = da / (da - db)
                    kept.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            points = [k for k, n in zip(kept, kept[1:] + kept[:1]) if math.dist(k, n) > 1e-4]
        return points

    centre = 1.02
    for sx, sz, color in (
        (-1, 1, "#f25022"),
        (1, 1, "#7fba00"),
        (-1, -1, "#00a4ef"),
        (1, -1, "#ffb900"),
    ):
        paint = mat(f"pane {color}", color, rough=0.28, coat=1)
        at = (0, 0, centre)
        parts = [prism(pane(outline(1.0), sx, sz, 0.016), 0.24, paint, at, r=0.035, segments=4)]
        inner = pane(outline(0.84), sx, sz, 0.05)
        for y in (-0.12, 0.12):
            parts.append(prism(inner, 0.07, paint, (0, y, centre), r=0.022, segments=3))
        apart = {"move": (sx * 0.2, -0.06 * sz, sz * 0.17), "turn": 10 * sx * sz}
        joint(
            f"pane {color}",
            parts,
            [(0, {}), (0.9, apart), (1.5, apart), (2.1, {})],
            pivot=(sx * 0.35, 0, centre + sz * 0.35),
            axis=(0, 1, 0),
        )

    # Keyhole plate in the middle: turns like a lock once the panes are home
    disc(0.30, 0.40, white(), (0, 0, centre), (90, 0, 0), r=0.03, steps=72)
    circle = [math.radians(-68 + i * (316 / 32)) for i in range(33)]
    keyhole = [(0.085 * math.cos(a), 0.085 * math.sin(a) + 0.05) for a in circle]
    slot = [*keyhole, (-0.066, -0.17), (0.066, -0.17)]
    hole = [prism(slot, 0.03, graphite(), (0, y, centre), r=0.006) for y in (-0.202, 0.202)]
    joint(
        "keyhole",
        hole,
        [(0, {}), (0.9, {"turn": 90}), (2.2, {"turn": 90}), (2.8, {})],
        pivot=(0, 0, centre),
        axis=(0, 1, 0),
    )
    return dict(yaw=-24, lift=0.04, scale=0.98)


def chip():
    """llaccel. The 16x16 INT8 matrix engine, with a wavefront of data crossing the array."""
    ceramic = mat("ceramic", "#e6e4df", rough=0.5)
    idle = mat("mac idle", "#2b2f38", metal=0.5, rough=0.32)
    lit = [
        mat("mac 1", "#5b3df5", rough=0.3, glow=0.5),
        mat("mac 2", "#9a4bff", rough=0.3, glow=0.9),
        mat("mac 3", "#ff6fb1", rough=0.3, glow=1.3),
        mat("mac 4", "#ffb27a", rough=0.3, glow=1.7),
    ]
    parts = [
        box((1.62, 1.62, 0.13), ceramic, r=0.035, segments=4),
        box((1.22, 1.22, 0.05), brass(), (0, 0, 0.07), r=0.014),
        box(
            (1.16, 1.16, 0.05),
            mat("die", "#0d0f13", metal=0.4, rough=0.2, coat=1),
            (0, 0, 0.082),
            r=0.01,
        ),
    ]
    pitch = 1.08 / 16
    for i in range(16):
        for j in range(16):
            phase = i + j - 11
            material = lit[phase] if 0 <= phase < 4 else idle
            h = 0.05 + (0.045 * (phase + 1) / 4 if 0 <= phase < 4 else 0)
            at = ((i - 7.5) * pitch, (j - 7.5) * pitch, 0.10 + h / 2)
            parts.append(box((pitch * 0.82, pitch * 0.82, h), material, at, r=0.006, segments=1))
    for k in range(12):
        offset = (k - 5.5) * 0.105
        for x, y, w, d in (
            (offset, 0.72, 0.06, 0.09),
            (offset, -0.72, 0.06, 0.09),
            (0.72, offset, 0.09, 0.06),
            (-0.72, offset, 0.09, 0.06),
        ):
            parts.append(box((w, d, 0.02), brass(), (x, y, 0.066), r=0.005, segments=1))
    for part in parts:
        place(part, rot=(0, 0, 45))
    return dict(yaw=0, tilt=(38, 0), lift=0.92, scale=0.98)


def cubes():
    """Cohere. Training data: a tidy block of samples with the bad ones pulled out. In the clip they
    slide back in, blend with the rest, and get caught again."""
    coral = mat("coral", "#ff6b4a", rough=0.38, coat=0.3)
    n, pitch = 4, 0.33
    flagged = {
        (3, 0, 3): ((0.02, -0.22, 0.26), (18, 12, 24)),
        (0, 0, 1): ((-0.16, -0.24, 0), (0, 0, 14)),
        (1, 0, 2): ((0, -0.13, 0), (0, 0, 0)),
    }
    for x in range(n):
        for y in range(n):
            for z in range(n):
                if 0 < x < n - 1 and 0 < y < n - 1 and 0 < z < n - 1:
                    continue
                home = Vector(((x - 1.5) * pitch, (y - 1.5) * pitch, pitch / 2 + z * pitch))
                if (x, y, z) not in flagged:
                    box((0.305,) * 3, white(), home, r=0.035, segments=3)
                    continue
                move, turn = flagged[x, y, z]
                move = Vector(move)
                cube = box((0.305,) * 3, coral, home + move, turn, r=0.035, segments=3)
                back = Euler([math.radians(a) for a in turn]).to_quaternion().inverted()
                tidy = {"move": tuple(-move), "turn": math.degrees(back.angle)}
                late = 0.25 * len(joints)
                joint(
                    f"sample {len(joints) + 1}",
                    [cube],
                    [(0, {}), (1.0, tidy), (1.5 + late, tidy), (2.1 + late, {})],
                    pivot=home + move,
                    axis=back.axis if back.angle else (0, 0, 1),
                )
    return dict(yaw=34, scale=1.0)


def phone():
    """Playfair. The trading-signals app, with its chart standing off the screen, candle by candle."""
    up = mat("candle up", "#19b36b", rough=0.34, coat=0.5)
    down = mat("candle down", "#f0483e", rough=0.34, coat=0.5)
    frame = mat("titanium", "#9aa0a9", metal=0.75, rough=0.34)
    back = mat("phone back", "#3c4a63", rough=0.38, coat=0.4)
    prism(rounded_rect(0.94, 1.86, 0.15), 0.12, frame, (0, 0, 0.95), r=0.03, segments=4)
    prism(rounded_rect(0.86, 1.78, 0.12), 0.02, glass(), (0, -0.056, 0.95), r=0.004, segments=2)
    disc(0.03, 0.02, graphite(), (0, -0.066, 1.74), (90, 0, 0), r=0.004, steps=32)
    # The back: a glass panel and two cameras
    prism(rounded_rect(0.86, 1.78, 0.12), 0.02, back, (0, 0.056, 0.95), r=0.004, segments=2)
    prism(rounded_rect(0.34, 0.60, 0.12), 0.05, frame, (0.22, 0.08, 1.48), r=0.015)
    for z in (1.35, 1.61):
        disc(0.105, 0.05, graphite(), (0.22, 0.115, z), (90, 0, 0), r=0.012, steps=40)
        disc(0.07, 0.02, glass(), (0.22, 0.142, z), (90, 0, 0), r=0.004, steps=40)
    candles = [
        (0.42, 0.20),
        (0.56, 0.24),
        (0.50, -0.16),
        (0.72, 0.30),
        (0.66, -0.14),
        (0.92, 0.36),
        (1.10, 0.26),
    ]
    for i, (low, height) in enumerate(candles):
        material = up if height > 0 else down
        h = abs(height)
        x = (i - 3) * 0.108
        candle = [
            box((0.074, 0.13, h), material, (x, -0.12, low + h / 2), r=0.016),
            box((0.014, 0.014, h + 0.14), material, (x, -0.12, low + h / 2), r=0.004, segments=1),
        ]
        start = 0.9 + i * 0.2
        joint(
            f"candle {i + 1}",
            candle,
            [(0, {}), (0.5, {"size": 0}), (start, {"size": 0}), (start + 0.45, {})],
            pivot=(x, -0.06, low),
        )
    for i, width in enumerate((0.34, 0.22)):
        box((width, 0.03, 0.05), white(), (-0.34 + width / 2, -0.074, 1.60 - i * 0.09), r=0.012)
    return dict(yaw=-30, scale=1.0)


BUILDERS = {
    f.__name__: f
    for f in (car, cybercab.cybercab, satellite, rocket, vault, shield, chip, cubes, phone)
}


# ---------------------------------------------------------------- output


def join(parts, name):
    activate(parts[0])
    for part in parts:
        part.select_set(True)
    if len(parts) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = obj.data.name = name
    return obj


def assemble(name):
    """Builds a model and poses it: one object for everything fixed, one per moving joint."""
    joints.clear()
    pose = BUILDERS[name]()
    moving = {part for j in joints.values() for part in j.parts}
    fixed = [o for o in bpy.context.scene.objects if o.type == "MESH" and o not in moving]
    body = join(fixed, name)
    for key, j in joints.items():
        j.obj = join(j.parts, key)

    def turned(x, y, z):
        return Euler([math.radians(a) for a in (x, y, z)]).to_matrix().to_4x4()

    tilt_x, tilt_y = pose.get("tilt", (0, 0))
    stand = Matrix.Translation((0, 0, pose.get("lift", 0))) @ turned(tilt_x, tilt_y, 0)
    # Centre on the turntable axis, going by what can be seen at rest
    seen = [body] + [j.obj for j in joints.values() if j.keys[0][1].get("size", 1) > 0]
    points = [stand @ v.co for o in seen for v in o.data.vertices]
    xs, ys = [p.x for p in points], [p.y for p in points]
    centre = Matrix.Translation((-(min(xs) + max(xs)) / 2, -(min(ys) + max(ys)) / 2, 0))
    stand = Matrix.Scale(pose["scale"], 4) @ turned(0, 0, pose["yaw"]) @ centre @ stand

    body.data.transform(stand)
    if joints:
        rig(stand, pose.get("pause"))
    return body


def rig(stand, pause):
    """Hangs the joints off one empty that carries the model's pose, and keyframes them."""
    root = bpy.data.objects.new("rig", None)
    bpy.context.collection.objects.link(root)
    root.matrix_world = stand
    if pause:
        root["pause"] = pause  # read by the viewer: where the clip waits, e.g. with the doors open
    end = 0
    for j in joints.values():
        pivot = Vector(j.pivot)
        j.obj.data.transform(Matrix.Translation(-pivot))
        parent = joints[j.parent] if j.parent else None
        j.obj.parent = parent.obj if parent else root
        rest = pivot - Vector(parent.pivot) if parent else pivot
        j.obj.rotation_mode = "AXIS_ANGLE"
        for seconds, at in j.keys:
            frame = round(seconds * FPS)
            end = max(end, frame)
            j.obj.location = rest + Vector(at.get("move", (0, 0, 0)))
            j.obj.rotation_axis_angle = (math.radians(at.get("turn", 0)), *j.axis)
            j.obj.scale = (max(at.get("size", 1), 1e-4),) * 3
            for path in ("location", "rotation_axis_angle", "scale"):
                j.obj.keyframe_insert(path, frame=frame)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start, scene.frame_end = 0, end
    scene.frame_set(0)


def area_light(name, at, size, power, color=(1, 1, 1)):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "RECTANGLE"
    data.size, data.size_y = size
    data.energy = power
    data.color = color
    obj = bpy.data.objects.new(name, data)
    obj.location = at
    obj.rotation_euler = (Vector((0, 0, 0.8)) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(obj)


def studio():
    """Camera, softboxes, shadow-catching floor and render settings shared by every still."""
    scene = bpy.context.scene
    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    camera.data.sensor_fit = "VERTICAL"
    camera.data.angle = math.radians(CAMERA_FOV)
    camera.location = CAMERA_POS
    camera.rotation_euler = (CAMERA_TARGET - CAMERA_POS).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(camera)
    scene.camera = camera

    area_light("key", (-1.5, -1.6, 6.4), (5.0, 5.0), 520, (1, 0.98, 0.95))
    area_light("fill", (4.2, -4.0, 2.2), (2.6, 4.0), 90, (0.93, 0.96, 1))
    area_light("rim", (2.6, 3.4, 4.6), (3.0, 1.4), 170)

    world = bpy.data.worlds.new("world")
    scene.world = world
    background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    background.inputs["Color"].default_value = (1, 1, 1, 1)
    background.inputs["Strength"].default_value = 0.5

    bpy.ops.mesh.primitive_plane_add(size=30)
    bpy.context.object.is_shadow_catcher = True

    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == "METAL"
    scene.cycles.device = "GPU"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = SIZE
    # The same tone curve as three.js's NeutralToneMapping, so stills and viewer agree
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 86


def feather_shadow(image):
    """Fades the caught shadow out before the edge of the frame, so stills can overlap or sit on any
    background without showing their outline. Shadow pixels are the black, part-transparent ones."""
    pixels = np.empty(SIZE * SIZE * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(SIZE, SIZE, 4)
    along = (np.arange(SIZE) + 0.5) / SIZE
    side = np.minimum(along, 1 - along) / 0.24
    base = along / 0.15  # row 0 is the bottom of the image
    fade = np.clip(side, 0, 1)[None, :] * np.clip(base, 0, 1)[:, None]
    fade = fade * fade * (3 - 2 * fade)
    shadow = (pixels[..., :3].max(axis=2) < 0.04) & (pixels[..., 3] < 0.98)
    pixels[..., 3] = np.where(shadow, pixels[..., 3] * fade, pixels[..., 3])
    image.pixels.foreach_set(pixels.ravel())
    image.update()


def export(name):
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(MODELS, f"{name}.glb"),
        export_format="GLB",
        export_apply=True,
        export_texcoords=False,
        export_animations=bool(joints),
        export_animation_mode="SCENE",
        export_anim_scene_split_object=False,  # one clip that moves every joint together
        export_extras=True,
    )


def main():
    names = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    unknown = set(names) - set(BUILDERS)
    if unknown:
        sys.exit(f"Unknown model: {', '.join(sorted(unknown))}. Choose from {', '.join(BUILDERS)}")
    os.makedirs(RENDERS, exist_ok=True)
    os.makedirs(MODELS, exist_ok=True)
    for name in names or BUILDERS:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        assemble(name)
        export(name)
        studio()
        bpy.context.scene.render.filepath = os.path.join(RENDERS, f"{name}.webp")
        bpy.ops.render.render(write_still=True)
        still = bpy.data.images.load(bpy.context.scene.render.filepath)
        feather_shadow(still)
        still.save(quality=86)
        still.scale(SMALL, SMALL)
        still.save(filepath=os.path.join(RENDERS, f"{name}-{SMALL}.webp"), quality=84)
        vertices = sum(len(o.data.vertices) for o in bpy.data.objects if o.type == "MESH")
        print(f"built {name}: {vertices} vertices")


main()
