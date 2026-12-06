"""Set the basic format for the active scene."""
import bpy

WIDTH = 1920
HEIGHT = 1080
FPS = 24
FRAME_START = 1
FRAME_END = 120

if FRAME_END < FRAME_START:
    raise ValueError("Set FRAME_END at or after FRAME_START.")

scene = bpy.context.scene
scene.render.resolution_x = WIDTH
scene.render.resolution_y = HEIGHT
scene.render.resolution_percentage = 100
scene.render.pixel_aspect_x = 1
scene.render.pixel_aspect_y = 1
scene.render.fps = FPS
scene.render.fps_base = 1
scene.frame_start = FRAME_START
scene.frame_end = FRAME_END

frame_count = FRAME_END - FRAME_START + 1
print(f"Shot setup: {WIDTH} × {HEIGHT}, {FPS} fps, {frame_count} frames.")
