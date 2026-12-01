# Render the sample shot for "Check your own shot": a ball bouncing twice, animated on twos,
# with one drawing pushed off its arc (frame 23, near the top of the second arc) and a hold at the end. Writes PNG frames;
# ffmpeg turns them into dist/assets/clips/sample-bounce.mp4.
#   python scripts/make-sample-shot.py <frames-dir>
#   ffmpeg -framerate 24 -i <frames-dir>/f%03d.png -c:v libx264 -pix_fmt yuv420p -crf 23 dist/assets/clips/sample-bounce.mp4
import math, os, sys
from PIL import Image, ImageDraw

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
W, H, SCALE = 640, 360, 3  # drawn at 3x, then reduced, for smooth edges
GROUND = 300
R = 20
FRAMES = 48

def position(t):
    # Contacts at frames 13 and 31 (dropped from frame 1), then rolling to a stop.
    x = 70 + min(t, 40) * 11.5
    if t <= 13:
        y = 210 * (1 - ((t - 1) / 12) ** 2)
    elif t <= 31:
        u = (t - 13) / 18
        y = 4 * 120 * u * (1 - u)
    elif t <= 41:
        u = (t - 31) / 10
        y = 4 * 30 * u * (1 - u)
    else:
        y = 0
    return x, y

for frame in range(1, FRAMES + 1):
    drawing = frame if frame % 2 == 1 else frame - 1  # on twos: each drawing held 2 frames
    drawing = min(drawing, 41)                         # hold the last drawing
    x, y = position(drawing)
    if drawing == 23:
        y += 14                                        # the mistake students should find
    img = Image.new('RGB', (W * SCALE, H * SCALE), (251, 251, 249))
    d = ImageDraw.Draw(img)
    d.rectangle([0, GROUND * SCALE, W * SCALE, H * SCALE], fill=(228, 228, 223))
    d.line([0, GROUND * SCALE, W * SCALE, GROUND * SCALE], fill=(20, 20, 20), width=3 * SCALE)
    cx, cy = x * SCALE, (GROUND - R - y) * SCALE
    d.ellipse([cx - R * SCALE, cy - R * SCALE, cx + R * SCALE, cy + R * SCALE], fill=(255, 255, 255), outline=(20, 20, 20), width=3 * SCALE)
    img.resize((W, H), Image.LANCZOS).save(os.path.join(out, f'f{frame:03d}.png'))
print('rendered', FRAMES, 'frames to', out)
