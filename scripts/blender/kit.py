"""Material, curve, mesh and motion helpers shared by build.py and the car models."""

import math
from dataclasses import dataclass, field

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

TAU = math.tau


# ---------------------------------------------------------------- materials


def linear(hex_color):
    """'#rrggbb' to the linear RGBA Blender expects."""
    channels = [int(hex_color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels] + [1]


def mat(name, color, metal=0.0, rough=0.4, coat=0.0, glow=0.0):
    found = bpy.data.materials.get(name)
    if found:
        return found
    m = bpy.data.materials.new(name)
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = linear(color)
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Coat Roughness"].default_value = 0.08
    if glow:
        bsdf.inputs["Emission Color"].default_value = linear(color)
        bsdf.inputs["Emission Strength"].default_value = glow
    return m


def white():
    return mat("white", "#eceef0", rough=0.38, coat=0.3)


def graphite():
    return mat("graphite", "#202327", metal=0.2, rough=0.42)


def steel():
    return mat("steel", "#c3c8ce", metal=1, rough=0.26)


def glass():
    return mat("glass", "#0b0d10", rough=0.08, coat=1)


def brass():
    return mat("brass", "#e0b25a", metal=1, rough=0.24)


# ---------------------------------------------------------------- curves


def steps(a, b, n):
    """n + 1 numbers evenly from a to b."""
    return [a + (b - a) * i / n for i in range(n + 1)]


def mix(a, b, t):
    return a + (b - a) * t


def ease(t):
    """0 to 1, slowly at both ends."""
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


def spline(points, t, mirror=False):
    """Cubic B-spline shaped by control points, which it passes near rather than through. With
    `mirror`, it carries on into its reflection across the centreline at the start."""
    i = min(len(points) - 2, max(0, int(t)))
    t -= i
    b, c = points[i : i + 2]
    a = points[i - 1] if i else Vector((c.x, -c.y, c.z)) if mirror else b * 2 - c
    d = points[i + 2] if i + 2 < len(points) else c * 2 - b
    return (
        a * (1 - t) ** 3
        + b * (4 - 6 * t * t + 3 * t**3)
        + c * (1 + 3 * t + 3 * t * t - 3 * t**3)
        + d * t**3
    ) / 6


# ---------------------------------------------------------------- geometry


def link(name, mesh, material, smooth=40):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    if smooth:
        activate(obj)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth))
    return obj


def activate(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def modify(obj, kind, **settings):
    """Adds a modifier and applies it straight away."""
    activate(obj)
    m = obj.modifiers.new(kind, kind)
    for key, value in settings.items():
        setattr(m, key, value)
    bpy.ops.object.modifier_apply(modifier=m.name)
    return obj


def bevel(obj, width, segments=3, angle=30):
    modify(
        obj,
        "BEVEL",
        width=width,
        segments=segments,
        limit_method="ANGLE",
        angle_limit=math.radians(angle),
        harden_normals=False,
    )
    activate(obj)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return obj


def place(obj, at=(0, 0, 0), rot=(0, 0, 0)):
    """Moves an object (rotation in degrees) and bakes the transform into its mesh."""
    obj.data.transform(
        Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
    )
    return obj


def box(size, material, at=(0, 0, 0), rot=(0, 0, 0), r=0.02, segments=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    mesh = bpy.data.meshes.new("box")
    bm.to_mesh(mesh)
    bm.free()
    obj = link("box", mesh, material)
    if r:
        bevel(obj, r, segments)
    return place(obj, at, rot)


def lathe(points, material, at=(0, 0, 0), rot=(0, 0, 0), steps=72, smooth=40):
    """Spins (radius, z) points around Z. Points on the axis collapse to a single vertex."""
    bm = bmesh.new()
    rings = []
    for radius, z in points:
        if radius < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append(
                [
                    bm.verts.new(
                        (radius * math.cos(i / steps * TAU), radius * math.sin(i / steps * TAU), z)
                    )
                    for i in range(steps)
                ]
            )
    for a, b in zip(rings, rings[1:]):
        for i in range(steps):
            j = (i + 1) % steps
            corners = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            unique = list(dict.fromkeys(corners))
            if len(unique) > 2:
                bm.faces.new(unique)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("lathe")
    bm.to_mesh(mesh)
    bm.free()
    return place(link("lathe", mesh, material, smooth), at, rot)


def disc(radius, depth, material, at=(0, 0, 0), rot=(0, 0, 0), r=0.01, steps=56):
    """A cylinder centred on its origin with rounded rims."""
    h = depth / 2
    arc = [(math.sin(a * TAU / 16) * r, math.cos(a * TAU / 16) * r) for a in range(0, 5, 2)]
    top = [(radius - r + s, h - r + c) for s, c in arc]
    points = [(0, h), *top, *[(x, -z) for x, z in reversed(top)], (0, -h)]
    return lathe(points, material, at, rot, steps)


def prism(outline, depth, material, at=(0, 0, 0), rot=(0, 0, 0), r=0.02, segments=3):
    """Extrudes an XZ outline along Y, centred on y=0."""
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, -depth / 2, z)) for x, z in outline])
    extruded = bmesh.ops.extrude_face_region(bm, geom=[face])
    moved = [v for v in extruded["geom"] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, depth, 0), verts=moved)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("prism")
    bm.to_mesh(mesh)
    bm.free()
    obj = link("prism", mesh, material)
    if r:
        bevel(obj, r, segments, angle=50)
    return place(obj, at, rot)


def rounded_rect(w, h, r, steps=10):
    points = []
    for cx, cz, start in (
        (w / 2 - r, h / 2 - r, 0),
        (-w / 2 + r, h / 2 - r, 90),
        (-w / 2 + r, -h / 2 + r, 180),
        (w / 2 - r, -h / 2 + r, 270),
    ):
        for i in range(steps + 1):
            a = math.radians(start + 90 * i / steps)
            points.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return points


def loft(rings, material, subdivisions=2):
    """Skins a list of equal-length closed rings, caps both ends and smooths the result."""
    bm = bmesh.new()
    verts = [[bm.verts.new(p) for p in ring] for ring in rings]
    n = len(rings[0])
    for a, b in zip(verts, verts[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(verts[0])
    bm.faces.new(verts[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("loft")
    bm.to_mesh(mesh)
    bm.free()
    obj = link("loft", mesh, material, smooth=0)
    modify(obj, "SUBSURF", levels=subdivisions)
    activate(obj)
    bpy.ops.object.shade_smooth()
    return obj


def cut(obj, tool):
    modify(obj, "BOOLEAN", operation="DIFFERENCE", object=tool, solver="EXACT")
    bpy.data.objects.remove(tool)
    activate(obj)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    return obj


# ---------------------------------------------------------------- motion


@dataclass
class Joint:
    parts: list
    pivot: tuple
    axis: tuple
    keys: list
    parent: str | None = None
    obj: object = field(default=None, repr=False)


joints: dict[str, Joint] = {}


def joint(name, parts, keys, pivot=(0, 0, 0), axis=(0, 0, 1), parent=None):
    """Makes some parts move as one, in the model's own coordinates.

    keys is a list of (seconds, pose); a pose may set turn (degrees about axis through pivot, right-
    handed), move (an offset) and size (a uniform scale about pivot). Anything left out is at rest.
    The still shows second 0, and the last key should be at rest too, so the clip can play again.
    A child joint (parent=another joint's name, created earlier) is carried along by its parent.
    """
    joints[name] = Joint(list(parts), tuple(pivot), tuple(axis), keys, parent)
