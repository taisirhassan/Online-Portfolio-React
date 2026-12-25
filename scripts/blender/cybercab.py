"""October 2024 Cybercab. Half-body tooling in millimetres, nose towards -X."""

import itertools
from functools import cache
from math import cos, hypot, pi, radians, sin

import bmesh
import bpy
from kit import TAU, box, joint, mat, prism, rounded_rect
from mathutils import Matrix
from mathutils import Vector as V

SCALE = 2.2 / 4250


def steps(a, b, n):
    return [a + (b - a) * i / n for i in range(n + 1)]


def mix(a, b, t):
    return a + (b - a) * t


def ease(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


def spline(points, t, mirror=False):
    """Cubic B-spline with a reflecting boundary on the centreline."""
    i = min(len(points) - 2, max(0, int(t)))
    t -= i
    b, c = points[i : i + 2]
    a = points[i - 1] if i else V((c.x, -c.y, c.z)) if mirror else b * 2 - c
    d = points[i + 2] if i + 2 < len(points) else c * 2 - b
    return (
        a * (1 - t) ** 3
        + b * (4 - 6 * t * t + 3 * t**3)
        + c * (1 + 3 * t + 3 * t * t - 3 * t**3)
        + d * t**3
    ) / 6


class Skin:
    """Collect surfaces, sharing vertices along patch boundaries."""

    def __init__(self):
        self.verts = {}
        self.faces = []
        self.colors = []
        self.slots = []

    def face(self, points, m):
        face = []
        for p in points:
            k = tuple(round(v, 3) for v in p)
            idx = self.verts.setdefault(k, len(self.verts))
            if idx not in face:
                face.append(idx)
        if len(face) < 3:
            return
        if m not in self.slots:
            self.slots.append(m)
        self.faces.append(face)
        self.colors.append(self.slots.index(m))

    def patch(self, rows, m, wrap=False, cap=False):
        for i, (a, b) in enumerate(itertools.pairwise(rows)):
            for j in range(len(a) if wrap else len(a) - 1):
                k = (j + 1) % len(a)
                self.face((a[j], b[j], b[k], a[k]), m(i, j) if callable(m) else m)
        if cap:
            for row in (rows[0], rows[-1]):
                self.face(row, m)

    def tube(self, path, r, m, n=6, loop=False):
        rows = []
        e = None
        for i, p in enumerate(path):
            t = (
                path[(i + 1) % len(path) if loop else min(i + 1, len(path) - 1)]
                - path[i - 1 if loop else max(i - 1, 0)]
            ).normalized()
            if e is None:
                e = t.orthogonal()
            v = t.cross(e).normalized()
            e = v.cross(t)
            rows.append([p + r * (e * cos(a) + v * sin(a)) for a in steps(0, TAU, n)[:-1]])
        self.patch(rows + rows[: int(loop)], m, True, not loop)

    def part(self, name, side=0):
        mesh = bpy.data.meshes.new(name)
        for m in self.slots:
            mesh.materials.append(m)
        mesh.from_pydata(list(self.verts), [], self.faces)
        mesh.polygons.foreach_set("material_index", self.colors)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        if not side:
            mirror = bmesh.ops.duplicate(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces))
            for v in mirror["geom"]:
                if isinstance(v, bmesh.types.BMVert):
                    v.co.y *= -1
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.02)
        elif side < 0:
            for v in bm.verts:
                v.co.y *= -1
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            e.smooth = e.calc_face_angle(pi) < radians(36)
        bm.to_mesh(mesh)
        bm.free()
        mesh.transform(Matrix.Scale(SCALE, 4))
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def coachwork():
    """Stations across the bonnet, canopy and blind fastback. The last rail
    carries the crisp shoulder that runs from the lamp tips to the tail."""
    cage = []

    def station(x, y, z):
        cage.append([V(p) for p in zip(x, y, z, strict=True)])

    station(
        [
            -2120,
            -2117,
            -2108,
            -2096,
            -2080,
            -2062,
            -2041,
            -2018,
            -1993,
            -1966,
            -1939,
            -1913,
            -1886,
            -1858,
            -1828,
            -1797,
        ],
        [0, 142, 275, 391, 487, 563, 625, 674, 719, 756, 790, 819, 843, 862, 875, 884],
        [569, 569, 570, 571, 574, 579, 586, 593, 603, 615, 628, 641, 653, 664, 674, 681],
    )
    for x, delta, w, z in [
        (
            -1960,
            249,
            901,
            [658, 657, 655, 652, 649, 648, 652, 660, 672, 689, 707, 722, 733, 740, 744, 744],
        ),
        (
            -1700,
            158,
            918,
            [780, 779, 775, 770, 763, 760, 764, 775, 792, 805, 813, 818, 818, 814, 806, 794],
        ),
        (
            -1410,
            101,
            914,
            [857, 855, 850, 843, 835, 832, 839, 851, 866, 875, 879, 879, 874, 864, 849, 828],
        ),
        (
            -1200,
            84,
            901,
            [893, 891, 888, 883, 877, 872, 872, 876, 880, 882, 882, 880, 875, 862, 836, 810],
        ),
    ]:
        station(
            [
                x + delta * q
                for q in [
                    0,
                    0.02,
                    0.08,
                    0.16,
                    0.26,
                    0.36,
                    0.465,
                    0.57,
                    0.67,
                    0.75,
                    0.82,
                    0.88,
                    0.93,
                    0.968,
                    0.99,
                    1,
                ]
            ],
            [0, 185, 346, 476, 558, 611, 654, 690, 729, 770, 805, 835, 859, 878, w - 10, w],
            z,
        )

    # Crown, cant rail, belt and shoulder stations. Keep the upper door
    # boundary and quarter-light in this same surface as the fixed roof.
    def cab(c, r, x, s, h, t, b, k, w, y, width):
        station(
            [mix(c, r, q) for q in (0, 0.073, 0.26, 0.49, 0.71, 0.88, 0.96, 1, 1)]
            + [mix(r, x, q) for q in (0.31, 0.68, 1)]
            + [mix(x, s, q) for q in (0.12, 0.48, 0.91, 1)],
            [
                0,
                w * 0.27,
                w * 0.51,
                w * 0.71,
                w * 0.84,
                w * 0.906,
                w * 0.954,
                w * 0.986,
                w,
                mix(w, y, 0.33) + 4,
                mix(w, y, 0.72) + 4,
                y,
                y + 5,
                mix(y, width, 0.52),
                width - 5,
                width,
            ],
            [
                h,
                h - 3,
                h - 10,
                h - 20,
                h - 31,
                h - 39,
                mix(h - 39, t, 0.3),
                mix(h - 39, t, 0.69),
                t,
                mix(t, b, 0.32),
                mix(t, b, 0.71),
                b,
                b - 8,
                mix(b, k, 0.53),
                k + 8,
                k,
            ],
        )

    cab(-1100, -987, -977, -1030, 945, 884, 883, 804, 797, 819, 895)
    cab(-883, -800, -755, -770, 1081, 1010, 902, 817, 770, 822, 886)
    cab(-634, -576, -521, -540, 1238, 1153, 924, 838, 747, 821, 880)
    cab(-377, -330, -296, -313, 1354, 1271, 948, 860, 724, 819, 878)
    cab(-106, -74, -70, -88, 1394, 1316, 974, 886, 715, 814, 880)
    cab(184, 208, 211, 185, 1384, 1306, 1002, 912, 714, 810, 888)
    cab(481, 525, 516, 477, 1348, 1269, 1035, 943, 720, 806, 900)
    cab(770, 800, 764, 747, 1293, 1219, 1063, 967, 730, 803, 918)
    cab(1025, 1048, 967, 979, 1232, 1162, 1097, 983, 741, 796, 934)
    cab(1200, 1195, 1112, 1171, 1187, 1134, 1120, 990, 751, 786, 942)
    cab(1428, 1401, 1385, 1398, 1124, 1084, 1052, 992, 764, 817, 944)
    cab(1745, 1699, 1686, 1700, 1030, 1005, 994, 972, 773, 842, 931)
    station(
        [
            2090,
            2087,
            2078,
            2062,
            2045,
            2027,
            2009,
            1992,
            1975,
            1960,
            1946,
            1933,
            1923,
            1916,
            1911,
            1907,
        ],
        [0, 153, 303, 436, 546, 630, 695, 747, 789, 824, 850, 869, 882, 890, 895, 897],
        [939, 938, 937, 936, 934, 932, 930, 928, 926, 924, 922, 920, 918, 916, 914, 912],
    )
    # After the quarter-light the roof edge unfolds into the upper haunch.
    # Spread the last narrow glass rails to let highlights flow into the tail.
    for i, heights in [
        (14, [1150, 1143, 1136, 1127, 1117, 1107, 1094, 1075, 1048, 1010, 990]),
        (15, [1090, 1083, 1076, 1067, 1058, 1048, 1037, 1025, 1012, 1000, 992]),
        (16, [1009, 1007, 1004, 1001, 998, 995, 991, 987, 982, 977, 972]),
    ]:
        for j, z in enumerate(heights, 5):
            cage[i][j].z = z
            if i == 14:
                cage[i][j].y = [682, 711, 732, 751, 774, 801, 824, 848, 881, 913, 942][j - 5]
            else:
                cage[i][j].y = mix(cage[i][5].y, cage[i][15].y, 1 - ((15 - j) / 10) ** 1.38)
                cage[i][j].x = mix(cage[i][5].x, cage[i][15].x, (j - 5) / 10)

    @cache
    def section(u):
        return [spline(col, u) for col in zip(*cage)]

    def top(u, v):
        # Taper the quarter-light into the rail without pulling the metal
        # out of shape. Reparameterise the surface only at the glass tip.
        if 8 < v < 15:
            taper = ease((u - 12.65) / 1.45) * ease((15.35 - u) / 1.3)
            v -= 0.68 * taper * (v - 8) * ease((15 - v) / 3.5)
        return spline(section(u), v, True)

    return top


def cybercab():
    gold = mat("Cab • champagne", "#ba995f", 0.87, 0.32, 0.21)
    disk = mat("Cab • spun gold", "#c5a775", 0.86, 0.28, 0.23)
    bowl = mat("Cab • satin hub", "#b99864", 0.87, 0.35, 0.18)
    bronze = mat("Cab • cut bevel", "#ebd5a0", 0.92, 0.24, 0.36)
    glass = mat("Cab • smoked glass", "#111b23", 0.29, 0.115, 0.66)
    frit = mat("Cab • frit", "#080a0f", 0.23, 0.2, 0.36)
    trim = mat("Cab • obsidian", "#191c22", 0.28, 0.32, 0.25)
    shadow = mat("Cab • gasket", "#08090c", 0, 0.64)
    gap = mat("Cab • panel return", "#3e3222", 0.44, 0.45)
    tire = mat("Cab • rubber", "#15161a", 0.02, 0.68)
    alloy = mat("Cab • titanium", "#73777b", 0.85, 0.32, 0.28)
    lamp = mat("Cab • projector", "#edf8ff", 0.12, 0.2, 0.34, 3)
    red = mat("Cab • light guide", "#fb1608", 0.12, 0.21, 0.4, 1.45)
    lens = mat("Cab • ruby", "#7e0a0b", 0.35, 0.23, 0.6)
    leather = mat("Cab • pebble leather", "#5b5751", 0.04, 0.49, 0.15)
    piping = mat("Cab • almond", "#c9bba7", 0.12, 0.47)
    felt = mat("Cab • carpet", "#25262a", 0, 0.79)
    body = Skin()
    door = Skin()
    top = coachwork()
    axles = [(-1430, 364, 405), (1318, 380, 423)]
    U = steps(0, 5, 25)[:-1] + steps(5, 11, 24)[:-1] + steps(11, 17, 30)
    J = steps(0, 15, 30)

    # Across the shoulder, down the flank and around both bumpers. All
    # three use the same rows for the shut line, rocker, lip and undertray.
    def rim(s):
        if s < 0:
            return top(0, s + 15)
        if s > 17:
            return top(17, 32 - s)
        return top(s, 15)

    @cache
    def section(s):
        p = rim(s)
        f = ease((1.45 - s) / 5.45)
        r = ease((s - 15.5) / 3.6)
        normal = rim(s + 0.01) - rim(s - 0.01)
        normal = V((-normal.y, normal.x, 0)).normalized()
        sill = 325 + 0.052 * (p.x + 1000)
        bottom = 145 + 60 * ease((p.x - 900) / 1170)
        # Spacing along the door cut and normal displacement of the skin.
        side = [
            (0, 0),
            (0.024, 4),
            (0.055, 6),
            (0.099, 7),
            (0.18, 8),
            (0.30, 10),
            (0.44, 12),
            (0.58, 13),
            (0.71, 12),
            (0.81, 10),
            (0.91, 6),
            (0.986, 2),
            (1, 1),
        ]
        side = [(mix(p.z, sill, t), d) for t, d in side] + [
            (sill - 5, -5),
            (sill - 12, -8),
            (sill - 19, -3),
            (sill - 30, 1),
            (bottom + 35, -7),
            (bottom + 12, -15),
            (bottom + 3, -26),
            (bottom, -55),
        ]
        widening = ease((p.y - 398) / 421) * ease((-s - 0.4) / 2.9)
        front = [
            (0, 0),
            (4, 1),
            (9, 3),
            (21, 6),
            (26 + 23 * widening, 7),
            (32 + 23 * widening, 9),
            (48 + 21 * widening, 10),
            (84, 11),
            (133, 10),
            (185, 6),
            (228, 0),
            (241, -2),
            (246, -4),
            (250, -10),
            (260, -15),
            (310, -23),
            (324, -14),
            (340, -11),
            (359, -19),
            (379, -53),
            (410, -116),
        ]
        rear = [
            (0, 0),
            (5, -2),
            (14, -8),
            (35, -21),
            (48, -28),
            (56, -35),
            (75, -49),
            (90, -55),
            (109, -14),
            (116, -9),
            (246, -5),
            (374, -1),
            (406, 0),
            (412, -3),
            (435, 31),
            (445, 34),
            (453, 30),
            (587, 15),
            (605, 23),
            (632, 7),
            (664, -71),
        ]
        rows = []
        for i, ((h, d), (zf, df), (zr, dr)) in enumerate(zip(side, front, rear, strict=True)):
            z = h * (1 - f - r) + (p.z - zf) * f + (p.z - zr) * r
            z -= (p.z - 569) * f * ease(i / 11)
            q = p + normal * (d * (1 - f - r) + df * f)
            q.x += dr * (ease((s - 16.7) / 5.9) if i < 10 else r)
            q.y -= r * ease((p.y - 760) / 140) * max(0, i - 9) * 1.65
            # The trailing edge rakes toward the roof. The front edge wraps
            # around the wheel and straightens at the sill.
            q.x += (
                ease(1 - abs(s - 5) / 1.65)
                * [
                    0,
                    -6,
                    -15,
                    -29,
                    -52,
                    -85,
                    -43,
                    -9,
                    9,
                    18,
                    19,
                    19,
                    19,
                    19,
                    19,
                    19,
                    19,
                    19,
                    19,
                    19,
                    19,
                ][i]
            )
            q.x -= ease(1 - abs(s - 11) / 2.5) * 0.312 * (p.z - max(sill, z))
            q.z = z
            rows.append(q)
        return rows

    def wall(s, t):
        # Sweep the outboard end of the projector back along the fender.
        s -= 0.69 * ease(1 - abs(s + 1.5) / 3.6) * ease(t / 5) * ease((10 - t) / 4)
        return spline(section(s), t)

    def cut(p):
        return min(hypot(p.x - x, max(p.z - z, 0)) - radius for x, z, radius in axles)

    floor = []

    def clipped(points, m, t):
        outline = []
        borders = []
        for a, b in zip(points[-1:] + points[:-1], points):
            da, db = cut(a), cut(b)
            if (da < 0) != (db < 0):
                q = mix(a, b, da / (da - db))
                x, z, _radius = min(axles, key=lambda axle: abs(axle[0] - q.x))
                normal = V((q.x - x, 0, max(q.z - z, 0))).normalized()
                q -= normal * cut(q)
                outline.append(q)
                borders.append((q, normal))
            if db >= 0:
                outline.append(b)
        if t == 19:
            d, c = points[-1], points[-2]
            if cut(d) >= 0:
                floor.append(d)
            if (cut(d) < 0) != (cut(c) < 0):
                p, n = min(borders, key=lambda b: b[0].z)
                lip = [
                    p,
                    p - 3 * n + V((0, 1, 0)),
                    p - 8 * n,
                    p - 11 * n - V((0, 6, 0)),
                    p - 11 * n + V((0, 568 - p.y, 0)),
                ]
                if cut(d) >= 0:
                    floor.extend(lip + [V((x, 568, 215))])
                else:
                    floor.extend(reversed(lip))
        body.face(outline, m)
        if len(borders) == 2:
            rows = []
            for q, n in borders:
                rows.append(
                    [
                        q + n * d + V((0, y, 0))
                        for d, y in [(0, 0), (-3, 1), (-8, 0), (-11, -6), (-11, 568 - q.y)]
                    ]
                )
            body.patch(rows, lambda i, j: trim if j < 3 else shadow)
            a, b = rows[0][-1], rows[1][-1]
            body.face([a, b, (x, 568, 215)], shadow)

    # The roof, quarter panels, door glazing and outer skins share a single
    # mathematical surface. Separate the moving islands only at tessellation.
    for a, b in itertools.pairwise(U):
        u = (a + b) / 2
        for c, d in itertools.pairwise(J):
            v = (c + d) / 2
            m = gold
            if 4 < u < 8 and v < 6.5:
                m = frit if u < 4.25 or u > 7.74 or v > 6 else glass
            if 5 < u < 14 and 8 < v < 11.5:
                m = frit if min(u - 5, 14 - u, abs(u - 11)) < 0.25 or v < 8.5 or v > 11 else glass
            skin = door if 5 < u < 11 and v > 8 else body
            skin.face([top(a, c), top(b, c), top(b, d), top(a, d)], m)
    S = steps(-15, 0, 30)[:-1] + U + steps(17, 32, 30)[1:]
    T = list(range(21))
    for a, b in itertools.pairwise(S):
        s = (a + b) / 2
        for t in T[:-1]:
            m = gold if t < 12 else trim
            if s < -1.5:
                if t < 5:
                    m = lamp if t in (1, 2) else glass if t == 3 and s > -10 else frit
                if 13 <= t <= 15 and s < -8:
                    m = shadow
            if s > 18:
                if t < 7:
                    m = red if t == 5 else lens if t in (4, 6) else frit
                if t == 13 and 18 < s < 27:
                    m = red
            pts = [wall(a, t), wall(b, t), wall(b, t + 1), wall(a, t + 1)]
            if 5 < s < 11 and t < 12:
                door.face(pts, m)
            else:
                clipped(pts, m, t)

    floor.append(wall(32, 20))
    body.face(floor, shadow)

    # Bonnet shut lines, the rear liftgate and the fine black surround of
    # the one-piece windscreen. Use the same parameter space as the skin.
    for v, m, r in [(6, gap, 2.6), (6.5, frit, 3.4)]:
        body.tube([top(u, v) for u in U if (u <= 4 if v == 6 else 4 <= u <= 8)], r, m, 5)
    body.tube([top(4, v) for v in J if v <= 6.5], 3.4, frit, 5)
    body.tube([top(8, v) for v in J if v <= 7.5], 2.8, gap, 5)
    body.tube([top(11.8, v) for v in J if v <= 8], 2.6, gap, 5)
    body.tube([top(u, 8 + 6.95 * ease((u - 13.5) / 3.5)) for u in U if u >= 11.8], 3.2, gap, 5)
    body.tube([wall(17.0, t) for t in range(14)], 3.2, gap, 5)
    # Recessed optics, camera and the horizontal louvers in the black chin.
    for t in (14.1, 15.05):
        body.tube([wall(s, t) + V((-5, 0, 0)) for s in steps(-15, -8.5, 16)], 4, trim, 5)
    for s in (-4.9, -3.6, -2.55):
        p = wall(s, 3.65)
        n = V((-0.63, 0.78, 0))
        body.tube([p - n * 2, p + n * 5], 10, alloy, 9)
        body.tube([p + n * 4, p + n * 8], 6, lamp, 9)
    details = Skin()
    details.tube([V((-2091, 0, 301)), V((-2113, 0, 301))], 13, frit, 10)
    details.tube([V((2057, 0, 903)), V((2075, 0, 903))], 12, frit, 10)
    body.tube([wall(s, 14.9) + V((0, 2, 0)) for s in steps(5.15, 12.2, 16)], 4, trim, 6)

    # Wheel mouldings and aero covers. The outer annulus rolls right over
    # the tyre shoulder, with a fine dark groove and a dished centre.
    def wheel(x, z):
        outer = 886 if x < 0 else 909

        def radial(profile, m, n=56):
            body.patch(
                [
                    [V((x + r * cos(a), outer + y, z + r * sin(a))) for r, y in profile]
                    for a in steps(0, TAU, n)
                ],
                m,
            )

        tyre = [(0, -233), (z - 66, -233), (z - 38, -230), (z - 14, -213), (z - 3, -191)]
        for y in (-144, -84):
            tyre.extend([(z, y - 9), (z - 4, y), (z, y + 9)])
        tyre.extend([(z, -43), (z - 3, -29), (z - 10, -15), (z - 24, -5), (z - 45, -15), (0, -29)])
        radial(tyre, tire, 48)
        radial(
            [
                (0, -24),
                (z - 29, -13),
                (z - 25, -8),
                (z - 26, -2),
                (z - 31, 2),
                (z - 46, 5),
                (z - 61, 6),
                (z - 64, 0),
                (z - 69, 0),
                (z - 71, 6),
                (z - 75, 7),
                (0.57 * z, 9),
                (0.56 * z, 9),
                (0.545 * z, 7),
                (44, -15),
                (33, -12),
                (21, 1),
                (14, 4),
                (0, 4),
            ],
            lambda i, j: (
                shadow if 6 <= j <= 8 else bronze if j == 16 else bowl if j >= 12 else disk
            ),
        )
        radial([(0, -245), (115, -245), (126, -233), (126, -216), (0, -216)], trim, 32)
        radial([(0, -370), (53, -370), (53, -238), (0, -238)], shadow, 16)

    for x, z, _ in axles:
        wheel(x, z)

    us = [u for u in U if 5 <= u <= 11]
    side_v = [v for v in J if v >= 8]

    def contour(u):
        return [top(u, v) for v in side_v] + [wall(u, t) for t in T[1:13]]

    outer = [contour(u) for u in us]

    def border(rows):
        return (
            [row[0] for row in rows]
            + rows[-1][1:]
            + [row[-1] for row in rows[-2::-1]]
            + rows[0][-2:0:-1]
        )

    edge = border(outer)

    def inset(p, xscale, zscale, depth):
        return V((-230 + (p.x + 230) * xscale, p.y - depth, 805 + (p.z - 805) * zscale))

    # Hemmed edges, black ceramic glass surround, and the padded door card.
    inner = []
    for row in outer:
        inner.append(
            [
                inset(
                    p,
                    1 - 0.061 * ease((j - 6) / 7),
                    1 - 0.064 * ease((j - 6) / 7),
                    9 + 83 * ease((j - 6) / 7),
                )
                for j, p in enumerate(row)
            ]
        )
    door.patch(
        inner,
        lambda i, j: (
            (frit if i in (0, len(us) - 2) or j in (0, 6) else glass)
            if j < 7
            else trim
            if j < 16 or j >= 23
            else leather
        ),
    )
    door.patch(
        [edge, [inset(p, 0.997, 0.996, 3) for p in edge], border(inner)],
        lambda i, j: gap if i == 0 else trim,
        True,
    )
    door.tube([inset(top(u, 11.5), 1, 1, 1) for u in us], 5, frit)
    door.tube([top(10.75, v) for v in side_v if v <= 11.5], 5, frit)
    # The aperture steps into the body before turning inwards to meet
    # the headliner, carpet and the two transverse cabin bulkheads.
    door.tube(edge, 3.25, gap, 5, True)
    jamb = [edge] + [
        [inset(p, sx, sz, d) for p in edge]
        for sx, sz, d in [
            (1.004, 1.008, 6),
            (1.006, 1.011, 37),
            (1.002, 1.004, 88),
            (0.955, 0.938, 107),
            (0.91, 0.877, 123),
        ]
    ]
    body.patch(jamb, lambda i, j: gold if i == 0 else shadow if i == 2 else trim, True)
    body.tube(jamb[-2][::2], 8, tire, 6, True)
    body.tube(jamb[-1][::2], 10, felt, 6, True)
    mouth = [[inset(p, 0.91, 0.877, 123) for p in row] for row in outer]

    def lining(row):
        return [
            [
                V((p.x, p.y * q, p.z + min(38, (p.z - 310) * 0.042) * (1 - q * q)))
                for q in steps(0, 1, 3)
            ]
            for p in row
        ]

    body.patch(lining(mouth[0]), felt)
    rear = lining(mouth[-1])
    for row in rear[1:-1]:
        for p in row[:-1]:
            p.x += (
                375 * ease((p.z - 410) / 420) * ease((1210 - p.z) / 190) * ease((724 - p.y) / 190)
            )
    body.patch(rear, felt)
    body.patch(lining([row[0] for row in mouth]), felt)
    body.patch(lining([row[-1] for row in mouth]), felt)

    # Repeater pod buried into the front fender.
    def pod(s, t, depth):
        return wall(s, t) + V((0, depth, 0))

    pod_rows = [
        [pod(s, t, d) for t, d in [(a, -3), (a + 0.05, h), (b - 0.05, h), (b, -3)]]
        for s, a, b, h in [
            (4.23, 2.68, 2.84, 2),
            (4.35, 2.6, 3.12, 10),
            (4.55, 2.42, 3.5, 14),
            (4.76, 2.24, 3.94, 10),
            (4.9, 2.13, 3.89, 0),
        ]
    ]
    body.patch(pod_rows, lambda i, j: gold if i < 2 and j == 1 else frit, True)
    for row in (pod_rows[0], pod_rows[-1]):
        body.face(row, frit)
    body.tube([pod(4.54, 3.05, 12), pod(4.64, 3.05, 14)], 8, alloy, 8)
    # Sliding knuckle tucked inside the front jamb. The short dog-leg
    # moves with the glass and is captured in the recessed pillar.
    body.tube([V((-1040, 820, 737)), V((-995, 824, 740)), V((-988, 844, 752))], 18, trim, 10)
    door.tube(
        [V((-942, 827, 692)), V((-973, 766, 711)), V((-1010, 748, 719)), V((-1040, 721, 711))],
        13,
        alloy,
        9,
    )
    door.tube([V((-1049, 719, 713)), V((-1029, 731, 715))], 16, trim, 10)

    # Armrest with a rising pull and a satin accent on its inside face.
    for offset, r, m in [(0, 23, trim), (13, 6, piping)]:
        door.tube(
            [
                V((x, y, z + offset))
                for x, y, z in [
                    (-825, 794, 722),
                    (-776, 747, 704),
                    (-650, 723, 632),
                    (-594, 721, 611),
                    (-528, 720, 605),
                    (85, 728, 626),
                    (194, 748, 634),
                    (250, 797, 635),
                ]
            ],
            r,
            m,
            9,
        )
    door.tube([row[22] for row in inner[3:-2]], 11, shadow)
    door.tube([row[16] for row in inner[3:-2]], 4, alloy)

    def block(dims, center, m, r=10):
        return box(
            [q * SCALE for q in dims], m, [q * SCALE for q in center], (0, 0, 0), r * SCALE, 2
        )

    # Two individual reclining seats, stitching, bolsters and head restraints.
    def cushion(profiles, m):
        rings = []
        for x, y, z, rx, ry in profiles:

            def power(t):
                return (1 if t >= 0 else -1) * abs(t) ** 0.55

            rings.append(
                [
                    V((x + rx * power(cos(a)), y + ry * power(sin(a)), z))
                    for a in steps(0, TAU, 20)[:-1]
                ]
            )
        body.patch(rings, m, True, True)

    block((1550, 1290, 82), (-226, 0, 326), felt, 29)
    for y in (260, 553):
        block((461, 51, 68), (3, y, 388), trim, 13)
        block((461, 51, 68), (3, -y, 388), trim, 13)
    cushion(
        [
            (13, 394, 394, 205, 205),
            (13, 394, 419, 248, 247),
            (10, 394, 465, 259, 260),
            (9, 394, 505, 248, 251),
            (7, 394, 525, 223, 224),
            (7, 394, 533, 186, 200),
        ],
        leather,
    )
    cushion(
        [
            (166, 394, 472, 74, 204),
            (172, 394, 552, 89, 250),
            (203, 394, 658, 80, 251),
            (250, 394, 782, 75, 237),
            (312, 394, 923, 67, 229),
            (339, 394, 974, 58, 207),
            (344, 394, 994, 39, 172),
        ],
        leather,
    )
    cushion(
        [
            (330, 394, 972, 37, 125),
            (347, 394, 994, 59, 149),
            (367, 394, 1065, 68, 152),
            (383, 394, 1115, 63, 146),
            (387, 394, 1136, 44, 129),
            (388, 394, 1140, 35, 110),
        ],
        leather,
    )
    for k in (-1, 1):
        y = 394 + k * 211
        cushion(
            [
                (-21, y, 457, 196, 33),
                (-25, y, 490, 213, 50),
                (-24, y, 530, 209, 50),
                (-19, y, 554, 187, 38),
                (-8, y, 563, 145, 22),
            ],
            leather,
        )
        cushion(
            [
                (155, y, 518, 54, 30),
                (145, y, 572, 71, 46),
                (171, y, 680, 69, 44),
                (218, y, 792, 64, 42),
                (270, y, 894, 55, 36),
                (312, y, 953, 34, 24),
            ],
            leather,
        )
        body.tube(
            [
                V((x, y + k * 41, z))
                for x, z in [
                    (-201, 507),
                    (-150, 521),
                    (-35, 526),
                    (96, 528),
                    (127, 548),
                    (163, 668),
                    (210, 785),
                    (265, 876),
                ]
            ],
            3,
            piping,
        )
    for x, z in [(126, 665), (177, 786), (242, 915)]:
        body.tube([V((x + 5 * q * q, 394 + q * 156, z)) for q in steps(-1, 1, 8)], 3, trim)

    block((437, 1110, 44), (545, 0, 811), trim, 17)
    block((228, 1380, 102), (-818, 0, 765), trim, 32)
    block((202, 1350, 28), (-812, 0, 803), leather, 12)
    block((28, 1260, 9), (-706, 0, 770), piping, 4)
    block((125, 143, 74), (-685, 0, 717), trim, 18)
    # The screen is tilted towards the passengers. A simple two-colour
    # navigation trace is modelled in the plane of the display.
    panel = mat("Cab • display", "#14222f", 0.05, 0.37, 0.08, 0.32)
    route = mat("Cab • navigation", "#62caf0", 0.08, 0.33, 0.14, 1.1)
    pitch = radians(12)

    def display(u, v, d):
        return V((-611 + d * cos(pitch) - v * sin(pitch), u, 739 + d * sin(pitch) + v * cos(pitch)))

    for x, w, h, r, d, m in [
        (0, 452, 261, 21, 22, alloy),
        (13, 447, 257, 20, 9, frit),
        (18, 423, 232, 13, 4, panel),
    ]:
        prism(
            [(a * SCALE, b * SCALE) for a, b in rounded_rect(w, h, r, 4)],
            d * SCALE,
            m,
            display(0, 0, x) * SCALE,
            (-12, 0, 90),
            0.8 * SCALE,
            1,
        )
    details.tube(
        [
            display(u, v, 21)
            for u, v in [(-53, -63), (-53, -28), (-25, -6), (81, -6), (114, 25), (114, 77)]
        ],
        3.7,
        route,
    )
    for v, w, m in [(75, 83, lamp), (53, 61, alloy), (-50, 74, route)]:
        details.tube([display(u, v, 21) for u in (-182, -182 + w)], 4, m)
    for u in (-37, 0, 37):
        details.tube([display(u, -96, d) for d in (19, 23)], 5, alloy, 8)
    details.part("Cab hardware", 1)

    block((19, 339, 151), (2115, 0, 412), frit, 8)
    block((8, 301, 132), (2126, 0, 412), trim, 3)
    body.part("Cybercab")

    # The hinge slides out first so the inner return clears the seal.
    def suspend(side):
        name = "Butterfly left" if side < 0 else "Butterfly right"
        obj = door.part(name, side)

        def motion(t):
            return {"turn": 61 * t, "move": (0, side * SCALE * (53 + 32 * ease(t * 3)), 0)}

        keys = [
            (0, {}),
            (0.21, motion(0.02)),
            (0.46, motion(0.18)),
            (0.78, motion(0.56)),
            (1.5, motion(1)),
            (2.3, motion(1)),
            (3.02, motion(0.56)),
            (3.34, motion(0.18)),
            (3.59, motion(0.02)),
            (3.8, {}),
        ]
        joint(
            name,
            [obj],
            keys,
            pivot=V((-1095, side * 858, 733)) * SCALE,
            axis=V((0.31 * side, -0.87, 0.50 * side)).normalized(),
        )

    for side in (-1, 1):
        suspend(side)
    return {"yaw": 36, "scale": 1.0, "pause": 1.9}
