"""The shape of the Tesla's body, in millimetres with the nose towards -X. Half of it: the other
side is a mirror image.

Two surfaces meet at the shoulder line. `top` is the bonnet, glass, roof and boot: u runs from 0 at
the nose to 18 at the tail, v from 0 on the centreline to 16 at the shoulder. `wall` hangs from the
shoulder and wraps around the bumpers: s follows u along the side and carries on past both ends, t
runs from 0 at the shoulder to 13 at the sill."""

from functools import cache, lru_cache
from math import exp, hypot, sin

from kit import ease, mix, spline
from mathutils import Vector as V

# x of the front and rear axle. They sit 340 up
AXLES = (-1445, 1435)


def station(x, y, z):
    """A cross-section with the 17 control points from the centreline to the shoulder."""
    assert len(x) == len(y) == len(z) == 17
    return [V(p) for p in zip(x, y, z)]


def cabin(c, r, x, h, t, b, w, y, W):
    """A station through the cabin. Takes x on the crown, at the glazing edge and at the waist; the
    height of the crown and of the top and bottom of the side windows; and the half width at the
    roof rail, at the belt and overall."""
    return station(
        [
            c,
            mix(c, r, 0.06),
            mix(c, r, 0.25),
            mix(c, r, 0.55),
            mix(c, r, 0.81),
            r,
            mix(r, x, 0.18),
            mix(r, x, 0.34),
            mix(r, x, 0.46),
            mix(r, x, 0.54),
            mix(r, x, 0.7),
            mix(r, x, 0.88),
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
            mix(w, y, 0.42) + 4,
            mix(w, y, 0.82) + 3,
            y,
            y + 5,
            mix(y, W, 0.55),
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
            mix(h - 42, t, 0.25),
            mix(h - 42, t, 0.53),
            mix(h - 42, t, 0.82),
            t,
            mix(t, b, 0.4),
            mix(t, b, 0.81),
            b,
            b - 10,
            b - 17,
            b - 34,
            b - 63,
        ],
    )


# Lengthwise splines through these follow the flow around the windscreen and through the cant rails
# fmt: off
HOOD = [0, 185, 365, 510, 576, 625, 669, 711, 747, 783, 810, 835, 858, 881, 901, 915, 920]
STATIONS = [
    station(
        [
            -2290, -2289, -2277, -2262, -2248, -2234, -2217, -2196, -2173, -2150, -2128, -2106,
            -2082, -2059, -2033, -2004, -1970,
        ],
        [0, 180, 340, 475, 550, 610, 667, 716, 760, 794, 821, 843, 862, 876, 887, 894, 898],
        [612, 612, 612, 615, 618, 622, 628, 634, 640, 646, 651, 655, 658, 659, 658, 653, 644],
    ),
    station(
        [
            -2210, -2207, -2196, -2176, -2161, -2147, -2128, -2106, -2084, -2060, -2034, -2008,
            -1984, -1959, -1930, -1898, -1860,
        ],
        [y * f for y, f in zip(HOOD, [0.97] * 10 + [0.978] + [0.98] * 4 + [0.981, 0.985])],
        [672, 671, 669, 667, 667, 670, 681, 693, 703, 710, 715, 717, 716, 712, 706, 695, 682],
    ),
    station(
        [
            -1950, -1945, -1930, -1910, -1896, -1880, -1863, -1845, -1826, -1808, -1789, -1770,
            -1752, -1734, -1715, -1697, -1680,
        ],
        HOOD,
        [755, 753, 746, 739, 737, 740, 760, 781, 794, 799, 800, 798, 793, 783, 769, 751, 730],
    ),
    station(
        [
            -1580, -1577, -1566, -1551, -1539, -1526, -1511, -1496, -1481, -1465, -1450, -1435,
            -1420, -1404, -1389, -1374, -1360,
        ],
        [0, 198, 390, 540, 607, 650, 689, 727, 760, 788, 813, 837, 860, 883, 904, 918, 924],
        [815, 812, 805, 796, 794, 801, 821, 835, 841, 844, 845, 845, 843, 838, 827, 809, 787],
    ),
    station(
        [
            -1250, -1242, -1213, -1175, -1152, -1130, -1116, -1102, -1087, -1071, -1057, -1042,
            -1026, -1009, -991, -973, -955,
        ],
        [0, 210, 410, 572, 645, 700, 740, 764, 781, 794, 807, 818, 832, 851, 875, 898, 908],
        [875, 873, 865, 854, 850, 855, 864, 869, 872, 874, 875, 876, 877, 875, 868, 850, 826],
    ),
    cabin(-1145, -1010, -835, 928, 895, 884, 792, 823, 906),
    cabin(-832, -716, -584, 1100, 1003, 893, 780, 834, 903),
    cabin(-470, -413, -290, 1293, 1187, 901, 767, 841, 905),
    cabin(-163, -140, -78, 1402, 1281, 909, 756, 842, 908),
    cabin(83, 92, 105, 1434, 1312, 917, 748, 841, 911),
    cabin(315, 317, 315, 1440, 1320, 928, 745, 840, 912),
    cabin(630, 618, 610, 1413, 1290, 946, 741, 837, 916),
    cabin(935, 887, 864, 1347, 1222, 965, 737, 829, 924),
    cabin(1220, 1148, 1082, 1250, 1134, 984, 741, 816, 938),
    cabin(1480, 1362, 1270, 1145, 1052, 1003, 751, 799, 942),
    cabin(1695, 1560, 1460, 1060, 1014, 1012, 760, 790, 940),
    station(
        [
            1960, 1950, 1910, 1860, 1810, 1770, 1750, 1740, 1730, 1720, 1710, 1700, 1690, 1680,
            1670, 1660, 1650,
        ],
        [0, 202, 392, 537, 614, 657, 703, 744, 768, 787, 807, 829, 852, 878, 905, 925, 933],
        [988, 986, 982, 975, 974, 975, 981, 987, 993, 998, 1002, 1005, 1005, 1000, 987, 965, 938],
    ),
    station(
        [
            2188, 2181, 2164, 2141, 2119, 2098, 2078, 2059, 2041, 2023, 2004, 1982, 1962, 1941,
            1920, 1899, 1876,
        ],
        [0, 180, 340, 475, 552, 625, 681, 726, 762, 795, 820, 842, 864, 883, 900, 913, 918],
        [982, 981, 980, 977, 977, 978, 980, 982, 982, 981, 980, 978, 974, 967, 956, 938, 911],
    ),
    station(
        [
            2304, 2299, 2284, 2262, 2245, 2227, 2209, 2191, 2174, 2157, 2139, 2121, 2103, 2084,
            2064, 2042, 2018,
        ],
        [0, 177, 340, 465, 545, 608, 665, 715, 752, 785, 811, 834, 854, 869, 881, 889, 894],
        [1007, 1005, 1002, 997, 994, 991, 988, 983, 977, 971, 966, 961, 955, 947, 934, 913, 885],
    ),
]
# fmt: on


def shaped(rows):
    """Rounds off the nose and lifts the side windows a little."""
    for i, row in enumerate(rows):
        for j, p in enumerate(row):
            p.z -= max(0, 1 - i / 3) * max(0, 1 - (j / 14) ** 2) * 22
            if 6 <= i <= 13 and 8 <= j <= 11:
                p.z += 14 * (12 - j) / 4
            if 6 <= i <= 13 and 12 <= j <= 16:
                p.z += 11
    return rows


CAGE = shaped(STATIONS)

# How far the nose stands out from the shoulder line, and its height
NOSE = [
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
# The tail, likewise
TAIL = [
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
# The sides, with the height as a share of the way up from the sill, at 145, to the shoulder
SIDES = [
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


@cache
def section(u):
    """The control points at u."""
    return [spline(list(c), u) for c in zip(*CAGE)]


def top(u, v):
    # Bends the rows around the rear corner of the side windows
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
    """d out from `top`."""
    p = top(u, v)
    if d:
        a = top(u + 0.01, v) - top(u - 0.01, v)
        b = top(u, v + 0.01) - top(u, v - 0.01)
        p += a.cross(b).normalized() * d
    return p


def glazing(u, v):
    """`top`, with the side windows set in a little."""
    p = top(u, v)
    if 5 < u < 14.5 and 8.66 < v < 12.34:
        p.y -= 4 * min(1, (u - 5) * 4, (14.5 - u) * 4, (v - 8.66) * 3, (12.34 - v) * 3)
    return p


def perimeter(s):
    """The shoulder line."""
    if s < 0:
        return top(0, 16 + s)
    if s > 18:
        return top(18, 34 - s)
    return top(s, 16)


@cache
def profile(s):
    """Control points of the wall at s, from the shoulder down."""
    P = perimeter(s)
    f = ease((1.4 - s) / 8.2)
    r = ease((s - 16.6) / 8.2)
    A = perimeter(s + 0.005) - perimeter(s - 0.005)
    N = V((-A.y, A.x, 0)).normalized()
    rows = []
    for (dy, h), (dx, z), (dr, zr) in zip(SIDES, NOSE, TAIL):
        b = dy * (1 - f - r) + dx * f + dr * r
        z = (
            (145 + h * (P.z - 145)) * (1 - f - r)
            + (z + (P.z - 612) * h) * f
            + (zr + (P.z - 1007) * h) * r
        )
        rows.append(V((P.x + N.x * b, P.y + N.y * b, z)))
    return rows


@lru_cache(50000)
def wall(s, t):
    p = spline(profile(s), t)
    if -3 < s < 21:
        # The arches flare around the wheels
        dist = min(hypot(p.x - x, max(p.z - 340, 0)) for x in AXLES)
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
        p = mix(spline(profile(s), t), p, ease(t / 2))
    return p


def outer(s, t, d):
    """d out from `wall`."""
    p = wall(s, t)
    a = wall(s + 0.01, t) - wall(s - 0.01, t)
    b = wall(s, t + 0.01) - wall(s, t - 0.01)
    return p + d * a.cross(b).normalized()


def search(fn, x, a, b, n=18):
    """Where fn, which rises from a to b, reaches x."""
    for _ in range(n):
        c = (a + b) / 2
        if fn(c) < x:
            a = c
        else:
            b = c
    return (a + b) / 2


def locate(x, z):
    """s and t of the point on the side at x and z."""
    s = search(lambda s: perimeter(s).x, x, 0, 18)
    for _ in range(2):
        t = search(lambda k: -wall(s, k).z, -z, 0, 13, 12)
        s += (x - wall(s, t).x) / (perimeter(s + 0.01).x - perimeter(s - 0.01).x) * 0.02
    return s, t


def flank(x, z, d=0):
    """d out from the side at x and z."""
    s, t = locate(x, z)
    return outer(s, t, d)


def clearance(p):
    """How far p is outside the nearest wheel cut."""
    return min(hypot(p.x - x, max(0, p.z - 340)) - 368 for x in AXLES)


def front(v, h, d):
    """d out from the nose, v from the centreline: on the bumper below the bonnet's edge at h = 0,
    on the bonnet above it."""
    if h <= 0:
        return outer(v - 16, -h, d)
    return above(h * 0.36, v, d)


def back(v, h, d):
    """d out from the tail, v from the centreline and h down from the shoulder."""
    return outer(34 - v, h, d)


def chin(v, t, d):
    """d out from the front bumper, v from the centreline."""
    return outer(v - 16, t, d)
