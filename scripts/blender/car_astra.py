"""The Tesla, modelled by GPT Astra 6.3. These are its parts; car_surface.py has the shape they sit
on. Built as one half and mirrored. Nose towards -X; lengths are millimetres until the final
scale."""

import math
from math import cos, pi, sin

import bmesh
import bpy
from car_surface import (
    AXLES,
    above,
    back,
    chin,
    clearance,
    flank,
    front,
    glazing,
    outer,
    search,
    wall,
)
from kit import TAU, mat, mix, spline, steps
from mathutils import Matrix
from mathutils import Vector as V

# Where the surfaces are sampled: u and v on top, s and t on the walls
ALONG = steps(0, 4, 24)[:-1] + steps(4, 13, 36)[:-1] + steps(13, 18, 30)
ACROSS = [i / 3 for i in range(49)]
AROUND = steps(-16, 0, 48)[:-1] + ALONG + steps(18, 34, 48)[1:]
DOWN = steps(0, 13, 26)


def angles(n):
    """n directions, evenly around a circle."""
    return steps(0, TAU, n)[:-1]


class Paints:
    def __init__(self):
        self.red = mat("Candy red • tri-coat", "#bf0e19", 0.53, 0.22, 1)
        self.glass = mat("Solar glass", "#10161e", 0.21, 0.11, 0.95)
        self.shade = mat("Ceramic frit", "#06080c", 0.07, 0.17, 0.55)
        self.gap = mat("Reveals", "#25080b", 0.08, 0.49)
        self.trim = mat("Obsidian", "#121418", 0.3, 0.28, 0.35)
        self.dark = mat("Deep air", "#08090b", 0, 0.68)
        self.rubber = mat("Sport compound", "#17181b", 0, 0.71)
        self.graph = mat("Anthracite", "#3c4047", 0.83, 0.28, 0.3)
        self.silver = mat("Diamond cut", "#bbc0c7", 0.95, 0.21, 0.23)
        self.rotor = mat("Carbon ceramic", "#666970", 0.72, 0.42)
        self.led = mat("Running lights", "#eef8ff", 0.13, 0.18, 0.3, 2.3)
        self.tail = mat("Rear diode", "#f90902", 0.23, 0.2, 0.62, 0.8)
        self.lens = mat("Garnet lens", "#760617", 0.34, 0.21, 1)
        self.amber = mat("Amber marker", "#e38c27", 0.34, 0.2, 0.5)
        self.caliper = mat("Vermilion enamel", "#ec2918", 0.38, 0.24, 0.8)


class Half:
    """One side of the car: its faces, and the ways of making them."""

    def __init__(self):
        self.paint = Paints()
        self.verts = []
        self.faces = []
        self.colors = []
        self.slots = []
        self.smooth = []

    def vert(self, p):
        """Adds a point and returns its number, which is what faces are made of."""
        self.verts.append(tuple(p))
        return len(self.verts) - 1

    def face(self, idx, m, flip=False, soft=True):
        if m not in self.slots:
            self.slots.append(m)
        self.faces.append(tuple(reversed(idx)) if flip else tuple(idx))
        self.colors.append(self.slots.index(m))
        self.smooth.append(soft)

    def sheet(self, rows, m, flip=False, wrap=False):
        """Joins rows of points. The material can also depend on the row and column."""
        ids = [[self.vert(p) for p in row] for row in rows]
        for i, (a, b) in enumerate(zip(ids, ids[1:])):
            for j in range(len(a) if wrap else len(a) - 1):
                k = (j + 1) % len(a)
                self.face((a[j], b[j], b[k], a[k]), m(i, j) if callable(m) else m, flip)
        return ids

    def tube(self, path, r, m, n=6):
        """A tube of radius r along a path."""
        path = list(map(V, path))
        frame = None
        rows = []
        for i, p in enumerate(path):
            t = (path[min(i + 1, len(path) - 1)] - path[max(0, i - 1)]).normalized()
            if frame is None:
                frame = t.orthogonal()
            v = t.cross(frame).normalized()
            frame = v.cross(t)
            rows.append([p + r * (cos(a) * frame + sin(a) * v) for a in angles(n)])
        self.sheet(rows, m, True, True)

    def ribbon(self, fn, controls, m, d=3, num=3, flip=False):
        """A strip lying d above a surface. Each control is a place along it and the strip's two
        edges there, in the coordinates of fn."""
        controls = list(map(V, controls))
        rows = []
        for t in steps(0, len(controls) - 1, (len(controls) - 1) * num):
            x, a, b = spline(controls, t)
            rows.append([fn(x, h, d) for h in steps(a, b, 4)])
        ids = self.sheet(rows, m, flip)
        # Return around the perimeter into the parent panel. Preserve the face normals at the fine
        # parting edge with a separate flat-shaded side.
        if m not in (self.paint.glass, self.paint.amber) and d >= 3:
            edge = (
                [r[0] for r in ids] + ids[-1][1:] + [r[-1] for r in ids[-2::-1]] + ids[0][-2:0:-1]
            )
            low = []
            for i in edge:
                row, col = divmod(i - ids[0][0], 5)
                x, a, b = spline(controls, row / num)
                low.append(self.vert(fn(x, mix(a, b, col / 4), -1 if d <= 5 else d - 4.2)))
            for k in range(len(edge)):
                if abs(self.verts[edge[k]][1]) + abs(self.verts[edge[k - 1]][1]) < 0.1:
                    continue
                self.face(
                    [edge[k], edge[k - 1], low[k - 1], low[k]],
                    m if d <= 5 else self.paint.trim,
                    flip,
                )

    def line(self, fn, ctrl, r=3.45, m=None, d=1.7, n=4):
        """A thin tube along a surface, by default a gap between panels."""
        arr = list(map(V, ctrl))
        self.tube(
            [fn(*spline(arr, k), d) for k in steps(0, len(arr) - 1, n * (len(arr) - 1))],
            r,
            m or self.paint.gap,
            5,
        )

    def finish(self):
        """Adds the other side, welds the edges that panels share and makes one object of it all."""
        n = len(self.verts)
        self.verts.extend([(x, -y, z) for x, y, z in self.verts])
        self.faces.extend([tuple(k + n for k in reversed(f)) for f in self.faces])
        self.colors *= 2
        self.smooth *= 2
        mesh = bpy.data.meshes.new("car")
        mesh.from_pydata(self.verts, [], self.faces)
        for m in self.slots:
            mesh.materials.append(m)
        mesh.polygons.foreach_set("material_index", self.colors)
        for p, s in zip(mesh.polygons, self.smooth):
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


def head(car, controls, m, d):
    car.ribbon(front, controls, m, d, 4, True)


def lamp(car, controls, m, d):
    car.ribbon(back, controls, m, d, 4, True)


def skin(car):
    """Bonnet, glass, roof and boot."""
    paint = car.paint

    def finish(i, j):
        u = (ALONG[i] + ALONG[i + 1]) * 0.5
        v = (ACROSS[j] + ACROSS[j + 1]) * 0.5
        if 4.25 < u < 16 and v < 5.67:
            if u < 4.5 or u > 15.75 or v > 5.4:
                return paint.shade
            return paint.glass
        if 5 < u < 14.5 and 8.66 < v < 12.33:
            if 8.75 < u < 9.25 or 12.25 < u < 12.50:
                return paint.shade
            return paint.glass
        return paint.red

    car.sheet([[glazing(u, v) for v in ACROSS] for u in ALONG], finish)


def walls(car):
    """The sides and bumpers, cut out around the wheels, and the arches inside the cuts."""
    paint = car.paint
    cut = [{}, {}]

    def crossing(a, b):
        """Where the edge from a to b meets the cut."""
        a, b = V(a), V(b)
        if clearance(wall(*a)) < 0:
            a, b = b, a
        t = search(lambda t: -clearance(wall(*a.lerp(b, t))), 0, 0.0, 1.0, 14)
        q = wall(*a.lerp(b, t))
        key = tuple(round(k, 1) for k in q)
        cut[int(q.x > 0)][key] = q
        return q

    for s, s1 in zip(AROUND, AROUND[1:]):
        for t, t1 in zip(DOWN, DOWN[1:]):
            uv = [(s, t), (s1, t), (s1, t1), (s, t1)]
            pos = [wall(*k) for k in uv]
            ok = [clearance(p) >= 0 for p in pos]
            if not any(ok):
                continue
            points = []
            for i, p in enumerate(pos):
                if ok[i] != ok[i - 1]:
                    points.append(crossing(uv[i - 1], uv[i]))
                if ok[i]:
                    points.append(p)
            car.face(
                [car.vert(p) for p in points],
                paint.trim if t >= 12 or (s > 22 and t >= 11) else paint.red,
            )
    for x, edge in zip(AXLES, cut):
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
        car.sheet(rows, lambda i, j: paint.red if j < 3 else paint.dark)
        car.face([car.vert(row[-1]) for row in rows], paint.dark, False)


def headlights(car):
    """Nested strips: the reveal, the reflector and the light pipe."""
    paint = car.paint
    head(
        car,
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
        paint.shade,
        4,
    )
    head(
        car,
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
        paint.graph,
        7,
    )
    head(
        car,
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
        paint.led,
        10,
    )
    for v, h, w in [
        (3.78, -1.69, 0.24),
        (4.52, -1.55, 0.28),
        (5.36, -1.41, 0.3),
        (6.23, -1.19, 0.28),
    ]:
        head(
            car,
            [
                (v - w, h - 0.1, h + 0.09),
                (v - w * 0.77, h - 0.32, h + 0.27),
                (v + w * 0.78, h - 0.22, h + 0.34),
                (v + w, h, h + 0.14),
            ],
            paint.silver,
            10,
        )
        head(
            car,
            [(v - w * 0.7, h - 0.09, h + 0.02), (v + w * 0.7, h + 0.02, h + 0.15)],
            paint.glass,
            12,
        )
    head(
        car,
        [(10.4, 0.73, 0.84), (11, 1.33, 1.65), (11.65, 2.13, 2.29), (12.3, 2.7, 2.71)],
        paint.amber,
        9,
    )


def front_bumper(car):
    """The valance, the grille throat with its blades, and the air curtains."""
    paint = car.paint
    car.ribbon(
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
        paint.trim,
        4,
        4,
    )
    car.ribbon(
        chin,
        [
            (0, 7.77, 11.36),
            (2.8, 7.78, 11.37),
            (5.38, 7.98, 11.39),
            (5.85, 8.21, 11.35),
            (6.6, 11.28, 11.33),
        ],
        paint.dark,
        7,
        5,
    )
    for t in [8.65, 9.49, 10.36]:
        car.tube(
            [chin(v, t + 0.18 * (v / 6) ** 2, 9) for v in steps(0, 5.96 + (t - 8.6) * 0.21, 18)],
            4.5,
            paint.graph,
            5,
        )
    car.ribbon(
        chin,
        [
            (0, 11.5, 12.4),
            (3, 11.5, 12.44),
            (6.7, 11.47, 12.47),
            (7.7, 11.59, 12.42),
            (9.3, 12, 12.14),
        ],
        paint.graph,
        7,
        5,
    )
    car.ribbon(
        chin,
        [
            (8.28, 10.83, 10.89),
            (9, 9.33, 10.91),
            (9.87, 7.31, 10.53),
            (10.45, 6.52, 9.86),
            (10.85, 6.45, 8.29),
            (11.07, 6.62, 6.72),
        ],
        paint.trim,
        5,
    )
    car.ribbon(
        chin,
        [(8.95, 10.43, 10.51), (9.94, 7.72, 10.21), (10.5, 6.84, 9.24), (10.81, 6.83, 6.87)],
        paint.dark,
        7,
    )


def rear_lamps(car):
    """C-shaped lamps curling around the quarters, with the valance and reflectors below."""
    paint = car.paint
    lamp(
        car,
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
        paint.shade,
        4,
    )
    lamp(
        car,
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
        paint.lens,
        7,
    )
    lamp(
        car,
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
        paint.tail,
        10,
    )
    lamp(
        car,
        [
            (3.6, 4.29, 4.32),
            (5.4, 4.39, 4.69),
            (7.45, 4.45, 4.8),
            (9.4, 4.04, 4.65),
            (10.15, 3.15, 4.5),
            (11.35, 3.24, 3.83),
            (12.15, 3.26, 3.36),
        ],
        paint.tail,
        10,
    )
    lamp(
        car,
        [(2.12, 3.84, 3.9), (2.85, 3.73, 4.05), (4.4, 3.8, 4.13), (5.52, 3.93, 4.05)],
        paint.silver,
        10,
    )
    lamp(
        car,
        [
            (0, 10.48, 12.99),
            (2, 10.48, 12.99),
            (4.6, 10.62, 12.99),
            (7.7, 10.81, 12.99),
            (10.4, 11.7, 12.99),
            (12, 12.82, 12.96),
        ],
        paint.trim,
        4,
    )
    lamp(
        car,
        [
            (4.68, 9.96, 10.05),
            (5.15, 9.8, 10.15),
            (7.45, 9.76, 10.14),
            (9.1, 9.57, 9.81),
            (9.96, 9.45, 9.47),
        ],
        paint.lens,
        6,
    )


def gaskets(car):
    """Around the glass and between the panes."""
    paint = car.paint
    for v in (8 + 2 / 3, 12 + 1 / 3):
        car.tube([above(u, v, 1) for u in steps(5, 14.5, 38)], 7.0, paint.trim, 6)
    for u in (5, 14.5, 8.75, 9.25, 12.25, 12.5):
        car.tube([glazing(u, v) for v in steps(8 + 2 / 3, 12 + 1 / 3, 11)], 4.5, paint.trim, 5)
    for u in (7.4, 11.8):
        car.tube([above(u, v, 1) for v in steps(0, 5.66, 18)], 4.4, paint.shade, 5)
    car.tube([above(u, 5.66, 1) for u in steps(4.25, 16, 47)], 3.8, paint.trim, 5)


def panel_gaps(car):
    """The bonnet, the boot lid and the rear bumper."""
    car.line(front, [(0, -0.91), (1, -0.88), (2, -0.84), (3.07, -0.85)], 3.6)
    car.line(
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
    car.line(above, [(15.97, 5.56), (16.55, 5.42), (17.3, 5.25), (18, 5.19)])
    car.line(back, [(5.19, 0), (5.22, 1.56), (5.25, 2.65)])
    car.line(
        back,
        [(5.25, 4.93), (5.27, 5.78), (5.27, 6.37), (5.02, 6.65), (4.1, 6.84), (2, 6.95), (0, 6.96)],
    )


def rear_bumper(car):
    """The number plate recess and the diffuser vanes."""
    paint = car.paint
    lamp(
        car,
        [
            (0, 7.77, 10.15),
            (0.95, 7.76, 10.14),
            (1.46, 7.79, 10.08),
            (1.63, 8.26, 9.96),
            (1.68, 9.89, 9.92),
        ],
        paint.gap,
        4,
    )
    lamp(
        car,
        [(0, 7.99, 9.99), (1.29, 7.99, 9.99), (1.5, 8.1, 9.97), (1.55, 9.78, 9.81)],
        paint.trim,
        8,
    )
    for v in (0.64, 1.98, 3.45):
        car.sheet(
            [
                [
                    back(v + off, t, d)
                    for off, d in [(-0.06, 3), (-0.025, 23), (0.025, 23), (0.06, 3)]
                ]
                for t in steps(11, 12.98, 7)
            ],
            paint.graph,
        )


def doors(car):
    """The gaps around both doors and between the bumpers and wings."""
    # Split door reveals. Continue across the shoulder, then turn along the sill.
    for a, b in [(5.32, 5.07), (9.05, 9), (12.38, 12.67)]:
        car.line(above, [(a, 12.32), (mix(a, b, 0.4), 14.1), (b, 16)])
    car.line(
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
    car.line(outer, [(9, 0), (9.04, 2), (9, 4.3), (8.91, 6.5), (8.79, 8.65), (8.76, 10)], 3.65, n=7)
    a = search(lambda u: -clearance(wall(u, 3.48)), 0, 0, 3)
    car.line(
        outer,
        [(-6.30, 0), (-5.01, 1.19), (-3.18, 2.46), (-2, 2.83), (0, 3.10), (0.81, 3.33), (a, 3.48)],
        3,
    )
    end = search(lambda u: clearance(wall(u, 5.11)), 0, 15, 18)
    car.line(
        outer,
        [(19.08, 3.36), (18.69, 4.32), (18.52, 4.88), (18, 5.01), (17.3, 5.06), (end, 5.11)],
        3,
    )


def handles(car):
    """Pressed handles with a dark lip and a polished lower return."""
    paint = car.paint
    for x, z in [(-11, 789), (872, 841)]:

        def latch(a, b, d):
            return flank(x + a, z + b + 0.044 * a, d)

        car.ribbon(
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
            paint.shade,
            4,
            2,
        )
        car.ribbon(
            latch,
            [(-81, 0, 0.1), (-70, -4, 5), (34, -6, 6), (71, -10, 6), (78, 0, 0.1)],
            paint.graph,
            6,
            2,
        )
        car.tube([latch(a, 5, 7) for a in (-76, -30, 15, 69)], 1.9, paint.silver, 5)


def trims(car):
    """The camera housing, and the black sill with the crease above it."""
    paint = car.paint
    # Repeater / side camera housing
    car.ribbon(
        flank,
        [(-1097, 658, 660), (-1084, 635, 669), (-1031, 623, 664), (-963, 638, 643)],
        paint.trim,
        5,
        3,
    )
    car.ribbon(flank, [(-1083, 654, 657), (-1063, 651, 661), (-984, 643, 644)], paint.silver, 8, 2)
    # Piano black rocker and crease just above the battery tray
    car.ribbon(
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
        paint.trim,
        5,
        6,
    )
    car.line(
        outer,
        [(4.54, 11.9), (6.8, 11.52), (9.6, 11.46), (11.8, 11.18), (12.79, 11.04)],
        3,
        paint.graph,
        6,
        8,
    )


def mirror(car):
    """It grows up from the door near the front pillar."""
    paint = car.paint
    rings = []
    for dx, y, z, rx, rz in [
        (-758, 815, 896, 77, 47),
        (-747, 857, 912, 64, 34),
        (-719, 905, 927, 42, 25),
        (-701, 959, 962, 43, 26),
    ]:
        rings.append([V((dx + rx * cos(a), y, z + rz * sin(a))) for a in angles(12)])
    car.sheet(rings, paint.trim, False, True)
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
        for a in angles(24):
            u = r * math.copysign(abs(cos(a)) ** 0.8, cos(a))
            v = r * math.copysign(abs(sin(a)) ** 0.8, sin(a))
            row.append(V((-675 + x + u * 23, 977 + 105 * u, 992 + v * 55 + u * 12 - 9 * u * u)))
        rows.append(row)
    car.sheet(
        rows,
        lambda i, j: (
            paint.red if i < 5 and (j < 12 or j >= 23) else paint.trim if i < 8 else paint.silver
        ),
        True,
        True,
    )
    for i in (0, -1):
        car.face([car.vert(p) for p in rows[i]], paint.trim, i == 0)


def floor(car):
    """Flat and closed, except at the wheels."""
    paint = car.paint
    rim = [wall(s, 13) for s in AROUND]
    for x in AXLES:
        rim = [p for p in rim if abs(p.x - x) >= 368]
        for k in (-1, 1):
            p = flank(x + 368 * k, 145)
            rim.extend([p, V((p.x, 610, 145))] if k < 0 else [V((p.x, 610, 145)), p])
        rim.sort(key=lambda p: p.x)
    # Convex cells across the undertray. Only a narrow lip runs beside each tyre.
    for a, b in zip(rim, rim[1:]):
        if abs(a.x - b.x) < 0.01:
            continue
        car.face(
            [car.vert(v) for v in [a, b, V((b.x, 0, 139)), V((a.x, 0, 139))]],
            paint.dark,
            False,
            False,
        )


def radial(car, x, profile, material, n=56, reverse=False):
    """Spins a profile of (radius, y) pairs around the axle at x."""
    car.sheet(
        [[V((x + r * cos(a), y, 340 + r * sin(a))) for r, y in profile] for a in steps(0, TAU, n)],
        material,
        reverse,
    )


def on_wheel(x, a, r, j, y):
    """The point at radius r in direction a, then j sideways."""
    return V((x + cos(a) * r - sin(a) * j, y, 340 + sin(a) * r + cos(a) * j))


def tyre(car, x):
    paint = car.paint
    tread = [(253, 665), (294, 659), (318, 666), (334, 683), (339, 700)]
    for y in (730, 780, 830):
        tread.extend([(340, y - 6), (334, y - 3), (334, y + 3), (340, y + 6)])
    tread.extend(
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
    radial(car, x, tread, paint.rubber, 56, True)
    radial(car, x, [(285, 902), (283, 903.7), (280, 903.8), (279, 902)], paint.rubber, 56, True)
    radial(
        car,
        x,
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
        paint.graph,
        56,
        True,
    )
    radial(car, x, [(244, 901), (246, 904), (248, 906), (256, 907), (260, 905)], paint.silver)


def hub(car, x):
    """The rotor and the parts around the axle."""
    paint = car.paint
    radial(car, x, [(0.4, 836), (183, 836), (192, 831), (192, 806), (0.4, 806)], paint.rotor, 44)
    radial(car, x, [(73, 836), (78, 838), (83, 838), (87, 836)], paint.graph, 36)
    radial(car, x, [(150, 836), (152, 837), (154, 836)], paint.graph, 44)
    radial(car, x, [(1, 886), (47, 886), (59, 883), (66, 873), (66, 836)], paint.graph, 36)
    radial(car, x, [(1, 890), (23, 890), (26, 888), (27, 885)], paint.trim, 24)
    radial(car, x, [(24, 889), (26, 890), (28, 887)], paint.silver, 24)


def spokes(car, x):
    """Five forged Ys, each with a bolt, and the holes in the rotor behind them."""
    paint = car.paint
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
                        on_wheel(x, a, r, j + w * q, y + e)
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
            ids = car.sheet(
                rows, lambda i, j: paint.silver if j in (2, 3) else paint.graph, True, True
            )
            car.face(ids[0], paint.graph)
            car.face(ids[-1], paint.graph, True)
        # Five recessed bolts
        for rad, y, m in [(12, 886.5, paint.trim), (7.8, 888, paint.silver)]:
            car.face(
                [car.vert(on_wheel(x, a, 42 + rad * cos(b), rad * sin(b), y)) for b in angles(8)],
                m,
                True,
                False,
            )
        # Cross-drilled rotor
        for c in range(6):
            b = a + c * TAU / 30
            r = 171 if c % 2 else 157
            car.face(
                [
                    car.vert(on_wheel(x, b, r + 4.6 * cos(t), 4.6 * sin(t), 837.6))
                    for t in angles(5)
                ],
                paint.dark,
                True,
                False,
            )


def caliper(car, x):
    paint = car.paint
    a = 0.10 if x < 0 else pi - 0.10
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
                on_wheel(x, a + u, rad + w * q, 0, y)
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
    ids = car.sheet(rows, paint.caliper, False, True)
    car.face(ids[0], paint.caliper, True)
    car.face(ids[-1], paint.caliper)
    for h in (-0.11, 0, 0.11):
        car.tube([on_wheel(x, a + h, r, 0, 854) for r in (155, 190)], 2.6, paint.trim, 4)


PARTS = (
    skin,
    walls,
    headlights,
    front_bumper,
    rear_lamps,
    gaskets,
    panel_gaps,
    rear_bumper,
    doors,
    handles,
    trims,
    mirror,
    floor,
)


def car():
    half = Half()
    for part in PARTS:
        part(half)
    for x in AXLES:
        for part in (tyre, hub, spokes, caliper):
            part(half, x)
    half.finish()
    return dict(yaw=36, scale=1.0)
