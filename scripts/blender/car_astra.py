"""The Tesla, modelled by GPT Astra 6.3. Nose towards -X; lengths are millimetres until the final scale."""

import math
from functools import lru_cache
from math import cos, exp, pi, sin

import bmesh
import bpy
from mathutils import Matrix, Vector

from kit import TAU, mat


def car():
    red = mat("Candy red • tri-coat", "#bf0e19", 0.53, 0.22, 1)
    glass = mat("Solar glass", "#10161e", 0.21, 0.11, 0.95)
    shade = mat("Ceramic frit", "#06080c", 0.07, 0.17, 0.55)
    gap = mat("Reveals", "#25080b", 0.08, 0.49)
    trim = mat("Obsidian", "#121418", 0.3, 0.28, 0.35)
    dark = mat("Deep air", "#08090b", 0, 0.68)
    rubber = mat("Sport compound", "#17181b", 0, 0.71)
    graph = mat("Anthracite", "#3c4047", 0.83, 0.28, 0.3)
    silver = mat("Diamond cut", "#bbc0c7", 0.95, 0.21, 0.23)
    rotor = mat("Carbon ceramic", "#666970", 0.72, 0.42)
    led = mat("Running lights", "#eef8ff", 0.13, 0.18, 0.3, 2.3)
    tail = mat("Rear diode", "#f90902", 0.23, 0.2, 0.62, 0.8)
    lens = mat("Garnet lens", "#760617", 0.34, 0.21, 1)
    V = Vector
    verts = []
    faces = []
    paints = []
    slots = []
    smooth = []

    def vert(p):
        verts.append(tuple(p))
        return len(verts) - 1

    def face(idx, m, flip=False, soft=True):
        if m not in slots:
            slots.append(m)
        faces.append(tuple(reversed(idx)) if flip else tuple(idx))
        paints.append(slots.index(m))
        smooth.append(soft)

    def sheet(rows, m, flip=False, wrap=False, soft=True):
        ids = [[vert(p) for p in row] for row in rows]
        for i, (a, b) in enumerate(zip(ids, ids[1:])):
            for j in range(len(a) if wrap else len(a) - 1):
                k = (j + 1) % len(a)
                face((a[j], b[j], b[k], a[k]), m(i, j) if callable(m) else m, flip, soft)
        return ids

    def seq(a, b, n):
        return [a + (b - a) * i / n for i in range(n + 1)]

    def sub(a, n):
        return [z for x, y in zip(a, a[1:]) for z in seq(x, y, n)[:-1]] + [a[-1]]

    def clamp(x):
        return min(1, max(0, x))

    def ease(t):
        t = clamp(t)
        return t * t * (3 - 2 * t)

    def blend(a, b, t):
        return a + (b - a) * t

    def spline(a, t, center=False):
        k = max(0, min(len(a) - 2, int(t)))
        t -= k
        b = a[k]
        c = a[k + 1]
        p = a[k - 1] if k else (V((c.x, -c.y, c.z)) if center else 2 * b - c)
        q = a[k + 2] if k + 2 < len(a) else 2 * c - b
        return (
            p * ((1 - t) ** 3)
            + b * (4 - 6 * t * t + 3 * t**3)
            + c * (1 + 3 * t + 3 * t * t - 3 * t**3)
            + q * t**3
        ) / 6

    def tube(path, r, m, n=6, loop=False):
        path = list(map(V, path))
        frame = None
        rows = []
        for i, p in enumerate(path):
            t = (
                path[(i + 1) % len(path) if loop else min(i + 1, len(path) - 1)]
                - path[i - 1 if loop else max(0, i - 1)]
            ).normalized()
            if frame is None:
                frame = t.orthogonal()
            v = t.cross(frame).normalized()
            frame = v.cross(t)
            rows.append([p + r * (cos(a) * frame + sin(a) * v) for a in seq(0, TAU, n)[:-1]])
        sheet(rows + rows[: int(loop)], m, True, True)

    # Half skin. Longitudinal splines follow the flow around the windshield and
    # through the cant rails. Cross splines run from centreline to shoulder.
    cage = []

    def row(x, y, z):
        if type(x) == int:
            x = [x] * len(y)
        assert len(y) == len(z) == len(x) == 17
        cage.append([V(p) for p in zip(x, y, z)])

    row(
        [
            -2290,
            -2289,
            -2277,
            -2262,
            -2248,
            -2234,
            -2217,
            -2196,
            -2173,
            -2150,
            -2128,
            -2106,
            -2082,
            -2059,
            -2033,
            -2004,
            -1970,
        ],
        [0, 180, 340, 475, 550, 610, 667, 716, 760, 794, 821, 843, 862, 876, 887, 894, 898],
        [612, 612, 612, 615, 618, 622, 628, 634, 640, 646, 651, 655, 658, 659, 658, 653, 644],
    )
    yh = [0, 185, 365, 510, 576, 625, 669, 711, 747, 783, 810, 835, 858, 881, 901, 915, 920]
    row(
        [
            -2210,
            -2207,
            -2196,
            -2176,
            -2161,
            -2147,
            -2128,
            -2106,
            -2084,
            -2060,
            -2034,
            -2008,
            -1984,
            -1959,
            -1930,
            -1898,
            -1860,
        ],
        [y * f for y, f in zip(yh, [0.97] * 10 + [0.978, 0.98, 0.98, 0.98, 0.98, 0.981, 0.985])],
        [672, 671, 669, 667, 667, 670, 681, 693, 703, 710, 715, 717, 716, 712, 706, 695, 682],
    )
    row(
        [
            -1950,
            -1945,
            -1930,
            -1910,
            -1896,
            -1880,
            -1863,
            -1845,
            -1826,
            -1808,
            -1789,
            -1770,
            -1752,
            -1734,
            -1715,
            -1697,
            -1680,
        ],
        yh,
        [755, 753, 746, 739, 737, 740, 760, 781, 794, 799, 800, 798, 793, 783, 769, 751, 730],
    )
    row(
        [
            -1580,
            -1577,
            -1566,
            -1551,
            -1539,
            -1526,
            -1511,
            -1496,
            -1481,
            -1465,
            -1450,
            -1435,
            -1420,
            -1404,
            -1389,
            -1374,
            -1360,
        ],
        [0, 198, 390, 540, 607, 650, 689, 727, 760, 788, 813, 837, 860, 883, 904, 918, 924],
        [815, 812, 805, 796, 794, 801, 821, 835, 841, 844, 845, 845, 843, 838, 827, 809, 787],
    )
    row(
        [
            -1250,
            -1242,
            -1213,
            -1175,
            -1152,
            -1130,
            -1116,
            -1102,
            -1087,
            -1071,
            -1057,
            -1042,
            -1026,
            -1009,
            -991,
            -973,
            -955,
        ],
        [0, 210, 410, 572, 645, 700, 740, 764, 781, 794, 807, 818, 832, 851, 875, 898, 908],
        [875, 873, 865, 854, 850, 855, 864, 869, 872, 874, 875, 876, 877, 875, 868, 850, 826],
    )

    # x on the crown, glazing edge and waist, crown height, top & bottom
    # daylight openings, width at roof rail, belt width and overall half beam
    def cab(c, r, x, h, t, b, w, y, W):
        row(
            [
                c,
                blend(c, r, 0.06),
                blend(c, r, 0.25),
                blend(c, r, 0.55),
                blend(c, r, 0.81),
                r,
                blend(r, x, 0.18),
                blend(r, x, 0.34),
                blend(r, x, 0.46),
                blend(r, x, 0.54),
                blend(r, x, 0.70),
                blend(r, x, 0.88),
                x,
                x,
                x,
                x,
                x,
            ],
            [
                0,
                w * 0.31,
                w * 0.59,
                w * 0.78,
                w * 0.876,
                w * 0.912,
                w * 0.956,
                w * 0.982,
                w * 0.995,
                w,
                blend(w, y, 0.42) + 4,
                blend(w, y, 0.82) + 3,
                y,
                y + 5,
                blend(y, W, 0.55),
                W - 9,
                W,
            ],
            [
                h,
                h - 3,
                h - 12,
                h - 24,
                h - 34,
                h - 42,
                blend(h - 42, t, 0.25),
                blend(h - 42, t, 0.53),
                blend(h - 42, t, 0.82),
                t,
                blend(t, b, 0.4),
                blend(t, b, 0.81),
                b,
                b - 10,
                b - 17,
                b - 34,
                b - 63,
            ],
        )

    cab(-1145, -1010, -835, 928, 895, 884, 792, 823, 906)  # 5
    cab(-832, -716, -584, 1100, 1003, 893, 780, 834, 903)
    cab(-470, -413, -290, 1293, 1187, 901, 767, 841, 905)
    cab(-163, -140, -78, 1402, 1281, 909, 756, 842, 908)
    cab(83, 92, 105, 1434, 1312, 917, 748, 841, 911)
    cab(315, 317, 315, 1440, 1320, 928, 745, 840, 912)
    cab(630, 618, 610, 1413, 1290, 946, 741, 837, 916)
    cab(935, 887, 864, 1347, 1222, 965, 737, 829, 924)
    cab(1220, 1148, 1082, 1250, 1134, 984, 741, 816, 938)
    cab(1480, 1362, 1270, 1145, 1052, 1003, 751, 799, 942)
    cab(1695, 1560, 1460, 1060, 1014, 1012, 760, 790, 940)  # 15
    row(
        [
            1960,
            1950,
            1910,
            1860,
            1810,
            1770,
            1750,
            1740,
            1730,
            1720,
            1710,
            1700,
            1690,
            1680,
            1670,
            1660,
            1650,
        ],
        [0, 202, 392, 537, 614, 657, 703, 744, 768, 787, 807, 829, 852, 878, 905, 925, 933],
        [988, 986, 982, 975, 974, 975, 981, 987, 993, 998, 1002, 1005, 1005, 1000, 987, 965, 938],
    )
    row(
        [
            2188,
            2181,
            2164,
            2141,
            2119,
            2098,
            2078,
            2059,
            2041,
            2023,
            2004,
            1982,
            1962,
            1941,
            1920,
            1899,
            1876,
        ],
        [0, 180, 340, 475, 552, 625, 681, 726, 762, 795, 820, 842, 864, 883, 900, 913, 918],
        [982, 981, 980, 977, 977, 978, 980, 982, 982, 981, 980, 978, 974, 967, 956, 938, 911],
    )
    row(
        [
            2304,
            2299,
            2284,
            2262,
            2245,
            2227,
            2209,
            2191,
            2174,
            2157,
            2139,
            2121,
            2103,
            2084,
            2064,
            2042,
            2018,
        ],
        [0, 177, 340, 465, 545, 608, 665, 715, 752, 785, 811, 834, 854, 869, 881, 889, 894],
        [1007, 1005, 1002, 997, 994, 991, 988, 983, 977, 971, 966, 961, 955, 947, 934, 913, 885],
    )
    for i, Ring in enumerate(cage):
        for j, p in enumerate(Ring):
            p.z -= max(0, 1 - i / 3) * max(0, 1 - (j / 14) ** 2) * 22
            if 6 <= i <= 13 and 8 <= j <= 11:
                p.z += 14 * (12 - j) / 4
            if 6 <= i <= 13 and 12 <= j <= 16:
                p.z += 11

    @lru_cache(None)
    def section(u):
        return [spline(list(c), u) for c in zip(*cage)]

    def top(u, v):
        if 13 < u < 15.4 and 8 <= v <= 13:
            v += (
                ease((u - 13) / 1.85)
                * ease((15.4 - u) / 0.9)
                * min(1, v - 8, 13 - v)
                * 0.61
                * (10.5 - v)
            )
        return spline(section(u), v, True)

    def above(u, v, d=0):
        p = top(u, v)
        if d:
            a = top(u + 0.01, v) - top(u - 0.01, v)
            b = top(u, v + 0.01) - top(u, v - 0.01)
            p += a.cross(b).normalized() * d
        return p

    U = seq(0, 4, 24)[:-1] + seq(4, 13, 36)[:-1] + seq(13, 18, 30)
    J = sub(list(range(17)), 3)

    def finish(i, j):
        u = (U[i] + U[i + 1]) * 0.5
        v = (J[j] + J[j + 1]) * 0.5
        if 4.25 < u < 16 and v < 5.67:
            if u < 4.5 or u > 15.75 or v > 5.4:
                return shade
            return glass
        if 5 < u < 14.5 and 8.66 < v < 12.33:
            if 8.75 < u < 9.25 or 12.25 < u < 12.50:
                return shade
            return glass
        return red

    def glazing(u, v):
        p = top(u, v)
        if 5 < u < 14.5 and 8.66 < v < 12.34:
            p.y -= 4 * min(1, (u - 5) * 4, (14.5 - u) * 4, (v - 8.66) * 3, (12.34 - v) * 3)
        return p

    sheet([[glazing(u, v) for v in J] for u in U], finish)

    # Perimeter sweep under the shoulder line. Endcap section offsets are
    # displacement outwards and height. The sides use a normalized belt height.
    F = [
        (0, 612),
        (28, 583),
        (49, 552),
        (65, 515),
        (74, 465),
        (76, 415),
        (71, 370),
        (62, 340),
        (37, 317),
        (18, 264),
        (20, 216),
        (40, 174),
        (50, 151),
        (27, 140),
    ]
    R = [
        (0, 1007),
        (12, 996),
        (7, 968),
        (-10, 923),
        (-18, 866),
        (-24, 784),
        (-32, 703),
        (-34, 625),
        (-8, 577),
        (23, 518),
        (30, 436),
        (24, 352),
        (0, 288),
        (-44, 229),
    ]
    D = [
        (0, 1),
        (9, 0.962),
        (15, 0.91),
        (11, 0.85),
        (4, 0.759),
        (0, 0.644),
        (-6, 0.51),
        (-21, 0.377),
        (-44, 0.26),
        (-40, 0.197),
        (-13, 0.145),
        (-9, 0.082),
        (-20, 0.026),
        (-49, 0),
    ]

    def perimeter(s):
        if s < 0:
            return top(0, 16 + s)
        if s > 18:
            return top(18, 34 - s)
        return top(s, 16)

    @lru_cache(None)
    def profile(s):
        P = perimeter(s)
        f = ease((1.4 - s) / 8.2)
        r = ease((s - 16.6) / 8.2)
        A = perimeter(s + 0.005) - perimeter(s - 0.005)
        N = V((-A.y, A.x, 0)).normalized()
        rows = []
        for (dy, h), (dx, z), (dr, zr) in zip(D, F, R):
            b = dy * (1 - f - r) + dx * f + dr * r
            z = (
                (145 + h * (P.z - 145)) * (1 - f - r)
                + (z + (P.z - 612) * h) * f
                + (zr + (P.z - 1007) * h) * r
            )
            rows.append(V((P.x + N.x * b, P.y + N.y * b, z)))
        return rows

    axles = (-1445, 1435)

    @lru_cache(50000)
    def wall(s, t):
        p = spline(profile(s), t)
        if -3 < s < 21:
            dist = min(math.hypot(p.x - x, max(p.z - 340, 0)) for x in axles)
            p.y += (4 + 13 * ease((675 - p.z) / 225)) * exp(-(((dist - 370) / 100) ** 2))
            # Let the door scallop fade toward the corners.
            p.y += (
                26
                * exp(-(((t - 8.35) / 1.97) ** 2))
                * (1 - ease((1050 - abs(p.x)) / 480))
                * ease((s + 3) / 4)
                * ease((21 - s) / 4)
            )
            p.z += (
                (42 * sin((p.x + 1040) / 720) - 19)
                * exp(-(((t - 8.4) / 2.5) ** 2))
                * ease((1080 - abs(p.x)) / 420)
            )
        if t == 0:
            return perimeter(s)
        if t < 2:
            p = blend(spline(profile(s), t), p, ease(t / 2))
        return p

    def outer(s, t, d):
        p = wall(s, t)
        a = wall(s + 0.01, t) - wall(s - 0.01, t)
        b = wall(s, t + 0.01) - wall(s, t - 0.01)
        return p + d * a.cross(b).normalized()

    def search(fn, x, a, b, n=18):
        for _ in range(n):
            c = (a + b) / 2
            if fn(c) < x:
                a = c
            else:
                b = c
        return (a + b) / 2

    def ux(x):
        return search(lambda s: perimeter(s).x, x, 0, 18)

    def st(x, z):
        s = ux(x)
        for i in range(2):
            t = search(lambda k: -wall(s, k).z, -z, 0, 13, 12)
            s += (x - wall(s, t).x) / (perimeter(s + 0.01).x - perimeter(s - 0.01).x) * 0.02
        return s, t

    def flank(x, z, d=0):
        s, t = st(x, z)
        return outer(s, t, d)

    def wheelcut(p):
        return min(math.hypot(p.x - x, max(0, p.z - 340)) - 368 for x in axles)

    # Adapt quads to the arch openings, store the cut edge for the rolled lip.
    S = seq(-16, 0, 48)[:-1] + U + seq(18, 34, 48)[1:]
    T = seq(0, 13, 26)
    cut = [{}, {}]

    def crossing(a, b):
        a, b = V(a), V(b)
        pa, _pb = wall(*a), wall(*b)
        if wheelcut(pa) < 0:
            a, b = b, a
        t = search(lambda t: -wheelcut(wall(*a.lerp(b, t))), 0, 0.0, 1.0, 14)
        q = wall(*a.lerp(b, t))
        key = tuple(round(k, 1) for k in q)
        cut[int(q.x > 0)][key] = q
        return q

    for s, s1 in zip(S, S[1:]):
        for t, t1 in zip(T, T[1:]):
            uv = [(s, t), (s1, t), (s1, t1), (s, t1)]
            pos = [wall(*k) for k in uv]
            ok = [wheelcut(p) >= 0 for p in pos]
            if not any(ok):
                continue
            points = []
            for i, p in enumerate(pos):
                if ok[i] != ok[i - 1]:
                    points.append(crossing(uv[i - 1], uv[i]))
                if ok[i]:
                    points.append(p)
            face([vert(p) for p in points], trim if t >= 12 or (s > 22 and t >= 11) else red)
    for x, edge in zip(axles, cut):
        pts = sorted(edge.values(), key=lambda p: math.atan2(p.x - x, p.z - 340))
        rows = []
        for p in pts:
            d = V((p.x - x, 0, max(0, p.z - 340))).normalized()
            rows.append(
                [
                    p,
                    p - d * 4 + V((0, -1, 0)),
                    p - d * 6 + V((0, -6, 0)),
                    p - d * 6 + V((0, -25, 0)),
                    V((p.x, 610, p.z)),
                ]
            )
        sheet(rows, lambda i, j: red if j < 3 else dark)
        face([vert(row[-1]) for row in rows], dark, False)

    # Optics on the bumper returns. The coordinate crosses the hood break
    # at h=0. Nested strips provide the reveal, reflector and LED light pipe.
    def front(v, h, d):
        if h <= 0:
            return outer(v - 16, -h, d)
        return above(h * 0.36, v, d)

    def back(v, h, d):
        return outer(34 - v, h, d)

    def ribbon(fn, controls, m, d=3, num=3, flip=False):
        controls = list(map(V, controls))
        rows = []
        for t in seq(0, len(controls) - 1, (len(controls) - 1) * num):
            x, a, b = spline(controls, t)
            rows.append([fn(x, h, d) for h in seq(a, b, 4)])
        ids = sheet(rows, m, flip)
        # Return around the perimeter into the parent panel. Preserve the face
        # normals at the fine parting edge with a separate flat-shaded side.
        if m in (shade, trim, gap, lens, led, tail, dark, graph, silver) and d >= 3:
            edge = (
                [r[0] for r in ids] + ids[-1][1:] + [r[-1] for r in ids[-2::-1]] + ids[0][-2:0:-1]
            )
            low = []
            for i in edge:
                row, col = divmod(i - ids[0][0], 5)
                x, a, b = spline(controls, row / num)
                low.append(vert(fn(x, blend(a, b, col / 4), -1 if d <= 5 else d - 4.2)))
            for k in range(len(edge)):
                if abs(verts[edge[k]][1]) + abs(verts[edge[k - 1]][1]) < 0.1:
                    continue
                face([edge[k], edge[k - 1], low[k - 1], low[k]], m if d <= 5 else trim, flip)

    def head(c, m, d):
        ribbon(front, c, m, d, 4, True)

    head(
        [
            (2.76, -1.18, -1.12),
            (2.9, -1.77, -0.84),
            (3.3, -2.29, -0.62),
            (4.1, -2.44, -0.5),
            (5.6, -2.17, -0.24),
            (7.2, -1.65, 0.22),
            (9, -1.0, 1.03),
            (10.6, -0.1, 2.06),
            (12, 1.62, 2.97),
            (13.3, 3.26, 3.30),
        ],
        shade,
        4,
    )
    head(
        [
            (3.25, -1.72, -1.59),
            (3.65, -2.04, -1.3),
            (4.25, -2.13, -1.18),
            (5.5, -1.94, -0.96),
            (7, -1.54, -0.55),
            (8.5, -1.03, 0.08),
            (10, -0.32, 0.95),
            (11.3, 0.91, 1.96),
            (12.7, 2.84, 2.87),
        ],
        graph,
        7,
    )
    head(
        [
            (2.95, -1.11, -1.07),
            (3.19, -1.24, -0.84),
            (3.7, -1.21, -0.74),
            (5.5, -0.97, -0.43),
            (7.3, -0.36, 0.12),
            (9, 0.51, 0.91),
            (10.5, 1.51, 1.85),
            (12, 2.73, 2.83),
            (12.6, 3.00, 3.01),
        ],
        led,
        10,
    )
    for v, h, w in [
        (3.78, -1.69, 0.24),
        (4.52, -1.55, 0.28),
        (5.36, -1.41, 0.3),
        (6.23, -1.19, 0.28),
    ]:
        head(
            [
                (v - w, h - 0.1, h + 0.09),
                (v - w * 0.77, h - 0.32, h + 0.27),
                (v + w * 0.78, h - 0.22, h + 0.34),
                (v + w, h, h + 0.14),
            ],
            silver,
            10,
        )
        head([(v - w * 0.7, h - 0.09, h + 0.02), (v + w * 0.7, h + 0.02, h + 0.15)], glass, 12)
    head(
        [(10.4, 0.73, 0.84), (11, 1.33, 1.65), (11.65, 2.13, 2.29), (12.3, 2.7, 2.71)],
        mat("Amber marker", "#e38c27", 0.34, 0.2, 0.5),
        9,
    )

    # Front valance, grille throat and horizontal aero blades
    def chin(v, t, d):
        return outer(v - 16, t, d)

    ribbon(
        chin,
        [
            (0, 7.32, 11.93),
            (2, 7.33, 11.94),
            (4, 7.36, 11.96),
            (5.6, 7.49, 11.97),
            (6.1, 7.7, 11.97),
            (6.38, 8.5, 11.95),
            (7.06, 11.81, 11.9),
        ],
        trim,
        4,
        4,
    )
    ribbon(
        chin,
        [
            (0, 7.77, 11.36),
            (2.8, 7.78, 11.37),
            (5.38, 7.98, 11.39),
            (5.85, 8.21, 11.35),
            (6.6, 11.28, 11.33),
        ],
        dark,
        7,
        5,
    )
    for t in [8.65, 9.49, 10.36]:
        tube(
            [chin(v, t + 0.18 * (v / 6) ** 2, 9) for v in seq(0, 5.96 + (t - 8.6) * 0.21, 18)],
            4.5,
            graph,
            5,
        )
    ribbon(
        chin,
        [
            (0, 11.5, 12.4),
            (3, 11.5, 12.44),
            (6.7, 11.47, 12.47),
            (7.7, 11.59, 12.42),
            (9.3, 12, 12.14),
        ],
        graph,
        7,
        5,
    )
    ribbon(
        chin,
        [
            (8.28, 10.83, 10.89),
            (9, 9.33, 10.91),
            (9.87, 7.31, 10.53),
            (10.45, 6.52, 9.86),
            (10.85, 6.45, 8.29),
            (11.07, 6.62, 6.72),
        ],
        trim,
        5,
    )
    ribbon(
        chin,
        [(8.95, 10.43, 10.51), (9.94, 7.72, 10.21), (10.5, 6.84, 9.24), (10.81, 6.83, 6.87)],
        dark,
        7,
    )

    # Rear lamps, with open C-shaped signatures curling around the quarter.
    def lamp(c, m, d):
        ribbon(back, c, m, d, 4, True)

    lamp(
        [
            (1.37, 3.66, 3.7),
            (1.6, 3.18, 4.11),
            (2.84, 2.84, 4.38),
            (4.55, 2.69, 4.94),
            (6.3, 2.66, 5.1),
            (9.4, 2.72, 4.91),
            (11.7, 2.73, 4.39),
            (13.9, 2.98, 3.72),
            (15, 3.17, 3.2),
        ],
        shade,
        4,
    )
    lamp(
        [
            (1.57, 3.59, 3.68),
            (2, 3.22, 3.97),
            (3.5, 2.94, 4.18),
            (5.2, 2.83, 4.73),
            (7.5, 2.85, 4.87),
            (10.5, 2.98, 4.43),
            (12.8, 3.04, 3.9),
            (14.5, 3.22, 3.28),
        ],
        lens,
        7,
    )
    lamp(
        [
            (1.56, 3.58, 3.63),
            (2, 3.3, 3.62),
            (3.5, 3, 3.4),
            (5, 2.96, 3.37),
            (7.7, 2.96, 3.39),
            (10.8, 3, 3.42),
            (12.8, 3.07, 3.42),
            (14.4, 3.23, 3.25),
        ],
        tail,
        10,
    )
    lamp(
        [
            (3.6, 4.29, 4.32),
            (5.4, 4.39, 4.69),
            (7.45, 4.45, 4.8),
            (9.4, 4.04, 4.65),
            (10.15, 3.15, 4.5),
            (11.35, 3.24, 3.83),
            (12.15, 3.26, 3.36),
        ],
        tail,
        10,
    )
    lamp([(2.12, 3.84, 3.9), (2.85, 3.73, 4.05), (4.4, 3.8, 4.13), (5.52, 3.93, 4.05)], silver, 10)
    lamp(
        [
            (0, 10.48, 12.99),
            (2, 10.48, 12.99),
            (4.6, 10.62, 12.99),
            (7.7, 10.81, 12.99),
            (10.4, 11.7, 12.99),
            (12, 12.82, 12.96),
        ],
        trim,
        4,
    )
    lamp(
        [
            (4.68, 9.96, 10.05),
            (5.15, 9.8, 10.15),
            (7.45, 9.76, 10.14),
            (9.1, 9.57, 9.81),
            (9.96, 9.45, 9.47),
        ],
        lens,
        6,
    )

    # Glass channels, B pillar gaskets, roof joints, bonnet & deck reveals.
    def line(fn, ctrl, r=3.45, m=gap, d=1.7, n=4):
        arr = list(map(V, ctrl))
        tube([fn(*spline(arr, k), d) for k in seq(0, len(arr) - 1, n * (len(arr) - 1))], r, m, 5)

    for v in (8 + 2 / 3, 12 + 1 / 3):
        tube([above(u, v, 1) for u in seq(5, 14.5, 38)], 7.0, trim, 6)
    for u in (5, 14.5, 8.75, 9.25, 12.25, 12.5):
        tube([glazing(u, v) for v in seq(8 + 2 / 3, 12 + 1 / 3, 11)], 4.5, trim, 5)
    for u in (7.4, 11.8):
        tube([above(u, v, 1) for v in seq(0, 5.66, 18)], 4.4, shade, 5)
    tube([above(u, 5.66, 1) for u in seq(4.25, 16, 47)], 3.8, trim, 5)
    line(front, [(0, -0.91), (1, -0.88), (2, -0.84), (3.07, -0.85)], 3.6)
    line(
        above,
        [
            (-0.012, 6.77),
            (0.57, 6.44),
            (1.31, 6.03),
            (2.4, 5.94),
            (3.62, 6.02),
            (4.15, 6.12),
            (4.29, 5.65),
        ],
    )
    line(above, [(15.97, 5.56), (16.55, 5.42), (17.3, 5.25), (18, 5.19)])
    line(back, [(5.19, 0), (5.22, 1.56), (5.25, 2.65)])
    line(
        back,
        [(5.25, 4.93), (5.27, 5.78), (5.27, 6.37), (5.02, 6.65), (4.1, 6.84), (2, 6.95), (0, 6.96)],
    )
    # Rear bumper inset, registration recess and diffuser vanes
    lamp(
        [
            (0, 7.77, 10.15),
            (0.95, 7.76, 10.14),
            (1.46, 7.79, 10.08),
            (1.63, 8.26, 9.96),
            (1.68, 9.89, 9.92),
        ],
        gap,
        4,
    )
    lamp([(0, 7.99, 9.99), (1.29, 7.99, 9.99), (1.5, 8.1, 9.97), (1.55, 9.78, 9.81)], trim, 8)
    for v in (0.64, 1.98, 3.45):
        sheet(
            [
                [
                    back(v + off, t, d)
                    for off, d in [(-0.06, 3), (-0.025, 23), (0.025, 23), (0.06, 3)]
                ]
                for t in seq(11, 12.98, 7)
            ],
            graph,
        )
    # Split door reveals. Continue across the shoulder, then turn along the sill.
    for a, b in [(5.32, 5.07), (9.05, 9), (12.38, 12.67)]:
        line(above, [(a, 12.32), (blend(a, b, 0.4), 14.1), (b, 16)])
    line(
        outer,
        [
            (5.07, 0),
            (4.93, 1.2),
            (4.81, 2.7),
            (4.77, 4.5),
            (4.76, 6.9),
            (4.82, 9.54),
            (4.93, 9.98),
            (5.45, 10.05),
            (6.8, 10.02),
            (9, 10),
            (10.7, 10),
            (12.13, 9.94),
            (12.38, 9.85),
            (12.56, 9.33),
            (12.57, 8.49),
            (12.59, 7.2),
            (12.73, 6.2),
            (13.10, 5.02),
            (13.34, 4.04),
            (13.27, 3.21),
            (12.99, 1.8),
            (12.67, 0),
        ],
        3.65,
        n=5,
    )
    line(outer, [(9, 0), (9.04, 2), (9, 4.3), (8.91, 6.5), (8.79, 8.65), (8.76, 10)], 3.65, n=7)
    a = search(lambda u: -wheelcut(wall(u, 3.48)), 0, 0, 3)
    line(
        outer,
        [(-6.30, 0), (-5.01, 1.19), (-3.18, 2.46), (-2, 2.83), (0, 3.10), (0.81, 3.33), (a, 3.48)],
        3,
    )
    end = search(lambda u: wheelcut(wall(u, 5.11)), 0, 15, 18)
    line(
        outer,
        [(19.08, 3.36), (18.69, 4.32), (18.52, 4.88), (18, 5.01), (17.3, 5.06), (end, 5.11)],
        3,
    )
    # Pressed handles with a dark lip and polished lower return
    for x, z in [(-11, 789), (872, 841)]:

        def latch(a, b, d):
            return flank(x + a, z + b + 0.044 * a, d)

        ribbon(
            latch,
            [
                (-88, -1, 1),
                (-84, -8, 8),
                (-54, -10, 10),
                (19, -11, 11),
                (61, -17, 12),
                (81, -15, 10),
                (86, -4, 4),
            ],
            shade,
            4,
            2,
        )
        ribbon(
            latch,
            [(-81, 0, 0.1), (-70, -4, 5), (34, -6, 6), (71, -10, 6), (78, 0, 0.1)],
            graph,
            6,
            2,
        )
        tube([latch(a, 5, 7) for a in (-76, -30, 15, 69)], 1.9, silver, 5)
    # Repeater / side camera housing
    ribbon(
        flank,
        [(-1097, 658, 660), (-1084, 635, 669), (-1031, 623, 664), (-963, 638, 643)],
        trim,
        5,
        3,
    )
    ribbon(flank, [(-1083, 654, 657), (-1063, 651, 661), (-984, 643, 644)], silver, 8, 2)
    # Piano black rocker and crease just above the battery tray
    ribbon(
        outer,
        [
            (4.49, 11.89, 11.91),
            (5.14, 11.64, 12.6),
            (7, 11.56, 12.62),
            (9.5, 11.46, 12.65),
            (11.82, 11.19, 12.55),
            (12.75, 10.91, 12.44),
            (12.93, 11.98, 12.04),
        ],
        trim,
        5,
        6,
    )
    line(
        outer,
        [(4.54, 11.9), (6.8, 11.52), (9.6, 11.46), (11.8, 11.18), (12.79, 11.04)],
        3,
        graph,
        6,
        8,
    )

    # Wing mirrors. The base grows up from the door near the A pillar.
    def mirror():
        rings = []
        for dx, y, z, rx, rz in [
            (-758, 815, 896, 77, 47),
            (-747, 857, 912, 64, 34),
            (-719, 905, 927, 42, 25),
            (-701, 959, 962, 43, 26),
        ]:
            rings.append([V((dx + rx * cos(a), y, z + rz * sin(a))) for a in seq(0, TAU, 12)[:-1]])
        sheet(rings, trim, False, True)
        rows = []
        for x, r in [
            (-78, 0.09),
            (-73, 0.45),
            (-59, 0.75),
            (-37, 0.94),
            (-8, 1),
            (20, 0.99),
            (32, 0.955),
            (37, 0.89),
            (32, 0.827),
            (31, 0.65),
            (34, 0.01),
        ]:
            row = []
            for a in seq(0, TAU, 24)[:-1]:
                u = r * math.copysign(abs(cos(a)) ** 0.8, cos(a))
                v = r * math.copysign(abs(sin(a)) ** 0.8, sin(a))
                row.append(V((-675 + x + u * 23, 977 + 105 * u, 992 + v * 55 + u * 12 - 9 * u * u)))
            rows.append(row)
        sheet(
            rows,
            lambda i, j: red if i < 5 and (j < 12 or j >= 23) else trim if i < 8 else silver,
            True,
            True,
        )
        for i in (0, -1):
            face([vert(p) for p in rows[i]], trim, i == 0)

    mirror()
    # Flat battery floor, closed except at wheel tubs
    rim = [wall(s, 13) for s in S]
    for x in axles:
        rim = [p for p in rim if abs(p.x - x) >= 368]
        for k in (-1, 1):
            p = flank(x + 368 * k, 145)
            rim.extend([p, V((p.x, 610, 145))] if k < 0 else [V((p.x, 610, 145)), p])
        rim.sort(key=lambda p: p.x)
    # Convex cells across the undertray. Only a narrow lip runs beside each tyre.

    for a, b in zip(rim, rim[1:]):
        if abs(a.x - b.x) < 0.01:
            continue
        face([vert(v) for v in [a, b, V((b.x, 0, 139)), V((a.x, 0, 139))]], dark, False, False)

    # Wheels
    def wheel(x):

        def radial(section, material, n=56, reverse=False):
            sheet(
                [
                    [V((x + r * cos(a), y, 340 + r * sin(a))) for r, y in section]
                    for a in seq(0, TAU, n)
                ],
                material,
                reverse,
            )

        tyre = [(253, 665), (294, 659), (318, 666), (334, 683), (339, 700)]
        for y in (730, 780, 830):
            tyre.extend([(340, y - 6), (334, y - 3), (334, y + 3), (340, y + 6)])
        tyre.extend(
            [
                (339, 861),
                (335, 874),
                (325, 886),
                (310, 896),
                (289, 902),
                (269, 903),
                (263, 901),
                (254, 896),
                (253, 665),
            ]
        )
        radial(tyre, rubber, 56, True)
        radial([(285, 902), (283, 903.7), (280, 903.8), (279, 902)], rubber, 56, True)
        radial(
            [
                (261, 893),
                (262, 903),
                (258, 906),
                (248, 906),
                (244, 899),
                (244, 690),
                (248, 669),
                (258, 666),
                (261, 893),
            ],
            graph,
            56,
            True,
        )
        radial([(244, 901), (246, 904), (248, 906), (256, 907), (260, 905)], silver)
        radial([(0.4, 836), (183, 836), (192, 831), (192, 806), (0.4, 806)], rotor, 44)
        radial([(73, 836), (78, 838), (83, 838), (87, 836)], graph, 36)
        radial([(150, 836), (152, 837), (154, 836)], graph, 44)
        radial([(1, 886), (47, 886), (59, 883), (66, 873), (66, 836)], graph, 36)
        radial([(1, 890), (23, 890), (26, 888), (27, 885)], trim, 24)
        radial([(24, 889), (26, 890), (28, 887)], silver, 24)

        def point(a, r, j, y):
            return V((x + cos(a) * r - sin(a) * j, y, 340 + sin(a) * r + cos(a) * j))

        for k in range(5):
            a = k * TAU / 5 + 0.32
            # A forged Y with a recessed stem and two swept, machined outer faces
            for arm in [-1, 1]:
                rows = []
                for r, j, w, y in [
                    (47, arm * 13, 11, 877),
                    (87, arm * 16 + 4, 16, 885),
                    (133, arm * 32 + 10, 16, 895),
                    (216, arm * 65 + 15, 15, 905),
                    (241, arm * 72 + 15, 21, 901),
                ]:
                    rows.append(
                        [
                            point(a, r, j + w * q, y + e)
                            for q, e in [
                                (-1.16, -29),
                                (-1, -6),
                                (-0.85, -2),
                                (-0.62, 0),
                                (0.53, 0),
                                (0.78, -2),
                                (1.09, -8),
                                (1.1, -28),
                            ]
                        ]
                    )
                ids = sheet(rows, lambda i, j: silver if j in (2, 3) else graph, True, True)
                face(ids[0], graph)
                face(ids[-1], graph, True)
            # Five recessed bolts
            for rad, y, m in [(12, 886.5, trim), (7.8, 888, silver)]:
                face(
                    [
                        vert(point(a, 42 + rad * cos(b), rad * sin(b), y))
                        for b in seq(0, TAU, 8)[:-1]
                    ],
                    m,
                    True,
                    False,
                )
            # Cross-drilled rotor
            for c in range(6):
                b = a + c * TAU / 30
                r = 171 if c % 2 else 157
                face(
                    [
                        vert(point(b, r + 4.6 * cos(t), 4.6 * sin(t), 837.6))
                        for t in seq(0, TAU, 5)[:-1]
                    ],
                    dark,
                    True,
                    False,
                )
        a = 0.10 if x < 0 else pi - 0.10
        caliper = mat("Vermilion enamel", "#ec2918", 0.38, 0.24, 0.8)
        rows = []
        for u, rad, w in [
            (-0.47, 162, 11),
            (-0.41, 170, 26),
            (-0.32, 176, 33),
            (0, 178, 36),
            (0.32, 176, 33),
            (0.41, 170, 26),
            (0.47, 162, 11),
        ]:
            rows.append(
                [
                    point(a + u, rad + w * q, 0, y)
                    for q, y in [
                        (-1, 804),
                        (-1, 844),
                        (-0.77, 853),
                        (0.61, 853),
                        (1, 842),
                        (1, 795),
                        (-0.6, 795),
                    ]
                ]
            )
        ids = sheet(rows, caliper, False, True)
        face(ids[0], caliper, True)
        face(ids[-1], caliper)
        for h in (-0.11, 0, 0.11):
            tube([point(a + h, r, 0, 854) for r in (155, 190)], 2.6, trim, 4)

    for x in axles:
        wheel(x)

    # Mirror the complete tooling about the centreline, weld shared panel edges.
    n = len(verts)
    verts.extend([(x, -y, z) for x, y, z in verts])
    faces.extend([tuple(k + n for k in reversed(f)) for f in faces])
    paints *= 2
    smooth *= 2
    mesh = bpy.data.meshes.new("car")
    mesh.from_pydata(verts, [], faces)
    for m in slots:
        mesh.materials.append(m)
    mesh.polygons.foreach_set("material_index", paints)
    for p, s in zip(mesh.polygons, smooth):
        p.use_smooth = s
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.05)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new("car", mesh)
    bpy.context.collection.objects.link(obj)
    xs = [v.co.x for v in mesh.vertices]
    mesh.transform(Matrix.Scale(2.2 / (max(xs) - min(xs)), 4))
    return dict(yaw=36, scale=1.0)
