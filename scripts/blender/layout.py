"""The UW ASIC crypto chip's real layout as a video: its layers lift apart, then stack back up.

Every shape comes from the GDS its public repo builds. Cut a window out of it, render the frames
(Metal GPU, a few minutes), then encode them:

  curl -LO https://uw-asic.github.io/Crypto-Digital-Top/tinytapeout.gds
  uv run --with gdstk scripts/blender/layout_window.py tinytapeout.gds window.json
  blender -b --factory-startup -P scripts/blender/layout.py -- window.json frames/
  blender -b --factory-startup -P scripts/blender/layout_encode.py -- frames/ public/media
"""

import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))

from kit import mat

FPS = 30
SECONDS = 8
# Which second each layer leaves and is back by, and where the camera is halfway
LIFT, DROP = 0.5, 7.5
WINDOW = (84, 60)

# Sky130's metal stack in micrometres, a little taller than life so it reads. `level` is the group a
# layer travels with: each via moves with the metal under it
LAYERS = {
    # name: (bottom, top, colour, metalness, roughness, level)
    "diff": (0, 0.12, "#2f8f5b", 0, 0.5, 0),
    "poly": (0.15, 0.38, "#d8453b", 0.1, 0.4, 0),
    "contact": (0.12, 0.9, "#8d939c", 1, 0.4, 0),
    "li": (0.9, 1.05, "#7d5bd6", 0.6, 0.35, 1),
    "mcon": (1.05, 1.45, "#8d939c", 1, 0.4, 1),
    "met1": (1.45, 1.85, "#2f7bff", 0.75, 0.3, 2),
    "via1": (1.85, 2.2, "#b8bec8", 1, 0.4, 2),
    "met2": (2.2, 2.6, "#ff5fa2", 0.75, 0.3, 3),
    "via2": (2.6, 3.1, "#b8bec8", 1, 0.4, 3),
    "met3": (3.1, 3.8, "#21c7b5", 0.75, 0.3, 4),
    "via3": (3.8, 4.3, "#b8bec8", 1, 0.4, 4),
    "met4": (4.3, 5.0, "#ffb52e", 0.85, 0.28, 5),
}
GAP = 11


def ease(t):
    t = min(max(t, 0), 1)
    return t * t * t * (t * (6 * t - 15) + 10)


def apart(second, level):
    """How far a level has lifted, 0 to 1. The top goes first and comes back last."""
    late = (5 - level) * 0.13
    out = ease((second - LIFT - late) / 1.9)
    back = ease((second - (DROP - 1.9 - late)) / 1.9)
    return out - back


def mix(a, b, t):
    return a + (b - a) * t


def build(shapes):
    collection = bpy.context.scene.collection
    layers = []
    for name, (bottom, top, colour, metal, rough, level) in LAYERS.items():
        curve = bpy.data.curves.new(name, "CURVE")
        curve.dimensions = "2D"
        curve.fill_mode = "BOTH"
        curve.extrude = (top - bottom) / 2
        if name.startswith("met"):
            curve.bevel_depth = 0.025
            curve.bevel_resolution = 1
            curve.extrude -= 0.025
            curve.offset = -0.025
        for outline in shapes[name]:
            spline = curve.splines.new("POLY")
            spline.points.add(len(outline) - 1)
            spline.use_cyclic_u = True
            for point, (x, y) in zip(spline.points, outline, strict=True):
                point.co = (x, y, 0, 1)
        curve.materials.append(mat(name, colour, metal=metal, rough=rough, coat=0.3))
        layer = bpy.data.objects.new(name, curve)
        collection.objects.link(layer)
        layer.location.z = (bottom + top) / 2
        layers.append((layer, (bottom + top) / 2, level))

    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -1.52))
    die = bpy.context.object
    die.scale = (*WINDOW, 3)
    die.data.materials.append(mat("substrate", "#15181f", metal=0.3, rough=0.5))
    bpy.ops.mesh.primitive_plane_add(size=4000, location=(0, 0, -3.1))
    bpy.context.object.data.materials.append(mat("table", "#0b0d11", rough=0.6))
    return layers


def light():
    scene = bpy.context.scene
    for at, size, power in (
        ((-18, 10, 26), 14, 9000),
        ((22, -6, 16), 8, 3500),
        ((0, -24, 12), 10, 1600),
        # Further out, for when the stack is open and the camera has pulled back
        ((-90, 60, 130), 70, 380000),
        ((110, -60, 70), 50, 130000),
    ):
        lamp = bpy.data.lights.new("lamp", "AREA")
        lamp.size = size
        lamp.energy = power
        obj = bpy.data.objects.new("lamp", lamp)
        obj.location = at
        obj.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(obj)
        # The close lamps would be in the way of the open stack, so the two sets trade places
        far = Vector(at).length > 60
        for frame in range(1, FPS * SECONDS + 1):
            open_ = apart((frame - 1) / FPS, 3)
            lamp.energy = power * (open_ if far else 1 - open_)
            lamp.keyframe_insert("energy", frame=frame)
    world = bpy.data.worlds.new("world")
    scene.world = world
    background = world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.75, 0.82, 1, 1)
    background.inputs[1].default_value = 0.35


def animate(layers):
    scene = bpy.context.scene
    data = bpy.data.cameras.new("camera")
    camera = bpy.data.objects.new("camera", data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    data.lens = 70
    data.clip_end = 5000
    data.dof.use_dof = True
    for frame in range(1, FPS * SECONDS + 1):
        second = (frame - 1) / FPS
        for layer, rest, level in layers:
            layer.location.z = rest + GAP * level * apart(second, level)
            layer.keyframe_insert("location", index=2, frame=frame)
        away = ease((second - 0.3) / 2.6) - ease((second - 5.1) / 2.6)
        around = math.sin(math.pi * 2 * second / SECONDS)
        turn = math.radians(mix(-38, -38 + 14 * around, away))
        tilt = math.radians(mix(46, 24, away))
        distance = mix(58, 286, away)
        target = Vector((0, 0, mix(1.5, 29, away)))
        camera.location = target + distance * Vector(
            (math.sin(turn) * math.cos(tilt), -math.cos(turn) * math.cos(tilt), math.sin(tilt))
        )
        camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
        data.dof.focus_distance = distance * 0.98
        data.dof.aperture_fstop = mix(0.14, 2, away)
        camera.keyframe_insert("location", frame=frame)
        camera.keyframe_insert("rotation_euler", frame=frame)
        data.dof.keyframe_insert("focus_distance", frame=frame)
        data.dof.keyframe_insert("aperture_fstop", frame=frame)


def main():
    window, out, *frames = sys.argv[sys.argv.index("--") + 1 :]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    layers = build(json.loads(Path(window).read_text()))
    light()
    animate(layers)

    scene.render.engine = "CYCLES"
    preferences = bpy.context.preferences.addons["cycles"].preferences
    preferences.compute_device_type = "METAL"
    preferences.get_devices()
    for device in preferences.devices:
        device.use = device.type == "METAL"
    scene.cycles.device = "GPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.use_persistent_data = True
    scene.render.resolution_x = 960
    scene.render.resolution_y = 720
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    for frame in map(int, frames) if frames else range(1, FPS * SECONDS + 1):
        scene.frame_set(frame)
        scene.render.filepath = str(Path(out).resolve() / f"{frame:04}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
