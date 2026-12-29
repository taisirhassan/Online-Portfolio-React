"""A smaller patch of the crypto chip than layout.py's, as one transparent still per level for its page.

The camera is orthographic, so raising a level only ever moves it up the picture. That lets the page
lift the levels apart by sliding these stills over each other.

  uv run --with gdstk scripts/blender/layout_window.py tinytapeout.gds window.json 46 32
  blender -b --factory-startup -P scripts/blender/layout_layers.py -- window.json public/media
"""

import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))

from layout import LAYERS, build

TURN, TILT = math.radians(-34), math.radians(40)
SIZE = (1600, 1070)
MARGIN = 1.04


def light():
    scene = bpy.context.scene
    for at, size, power in (
        ((-40, 28, 68), 34, 105000),
        ((50, -28, 34), 28, 36000),
        ((0, -62, 40), 34, 29000),
    ):
        lamp = bpy.data.lights.new("lamp", "AREA")
        lamp.size = size
        lamp.energy = power
        obj = bpy.data.objects.new("lamp", lamp)
        obj.location = at
        obj.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(obj)
    world = bpy.data.worlds.new("world")
    scene.world = world
    background = world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.8, 0.86, 1, 1)
    background.inputs[1].default_value = 0.7


def look(width, height):
    scene = bpy.context.scene
    data = bpy.data.cameras.new("camera")
    data.type = "ORTHO"
    data.clip_end = 1000
    # The stack only grows upwards, so leave the room above it
    data.shift_y = 0.012
    camera = bpy.data.objects.new("camera", data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    away = Vector(
        (math.sin(TURN) * math.cos(TILT), -math.cos(TURN) * math.cos(TILT), math.sin(TILT))
    )
    camera.location = 300 * away
    camera.rotation_euler = (-away).to_track_quat("-Z", "Y").to_euler()
    # As wide as the window looks from this corner
    data.ortho_scale = MARGIN * (width * abs(math.cos(TURN)) + height * abs(math.sin(TURN)))


def main():
    window, out = sys.argv[sys.argv.index("--") + 1 :]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    shapes = json.loads(Path(window).read_text())
    points = [point for outline in shapes["li"] for point in outline]
    width, height = (2 * max(abs(point[axis]) for point in points) for axis in (0, 1))
    layers = build(shapes)
    bpy.data.objects.remove(bpy.data.objects["Plane"])
    light()
    look(width, height)

    scene.render.engine = "CYCLES"
    preferences = bpy.context.preferences.addons["cycles"].preferences
    preferences.compute_device_type = "METAL"
    preferences.get_devices()
    for device in preferences.devices:
        device.use = device.type == "METAL"
    scene.cycles.device = "GPU"
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = SIZE
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 82

    die = bpy.data.objects["Cube"]
    die.scale = (width, height, 1.6)
    die.location.z = -0.82
    for level in range(max(level for *_, level in LAYERS.values()) + 1):
        for layer, _, at in layers:
            layer.hide_render = at != level
        die.hide_render = level != 0
        file = str(Path(out).resolve() / f"crypto-layer-{level}.webp")
        scene.render.filepath = file
        bpy.ops.render.render(write_still=True)
        still = bpy.data.images.load(file)
        still.scale(SIZE[0] // 2, SIZE[1] // 2)
        still.save(filepath=file.replace(".webp", "-800.webp"), quality=80)


if __name__ == "__main__":
    main()
