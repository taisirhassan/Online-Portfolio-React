"""Encodes layout.py's frames as crypto.mp4, and the first one as its poster, crypto.webp."""

import sys
from pathlib import Path

import bpy

source, out = (Path(p).resolve() for p in sys.argv[sys.argv.index("--") + 1 :])
frames = sorted(source.glob("*.png"))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
image = bpy.data.images.load(str(frames[0]))
width, height = image.size

scene.render.resolution_x = width
scene.render.resolution_y = height
scene.render.fps = 30
scene.frame_end = len(frames)
# The frames already have their final colours
scene.view_settings.view_transform = "Standard"
settings = scene.render.image_settings

settings.file_format = "WEBP"
settings.quality = 86
image.save_render(str(out / "crypto.webp"), scene=scene)

strip = scene.sequence_editor_create().strips.new_image("frames", str(frames[0]), 1, 1)
for frame in frames[1:]:
    strip.elements.append(frame.name)
strip.frame_final_duration = len(frames)

settings.media_type = "VIDEO"
settings.file_format = "FFMPEG"
video = scene.render.ffmpeg
video.format = "MPEG4"
video.codec = "H264"
video.constant_rate_factor = "VERYLOW"
video.ffmpeg_preset = "BEST"
video.gopsize = 60
scene.render.use_file_extension = False
scene.render.filepath = str(out / "crypto.mp4")
bpy.ops.render.render(animation=True)
