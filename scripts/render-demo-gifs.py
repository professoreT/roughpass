"""Render each lesson demo as an animated GIF for Canvas, which cannot run the page script.
Reads canvas-export/demos.json (written by scripts/build-lessons.mjs) and writes
dist/assets/simple/demos/<name>.gif. Needs Pillow.
    python scripts/render-demo-gifs.py
"""
import json, pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'dist' / 'assets' / 'simple' / 'demos'
OUT.mkdir(parents=True, exist_ok=True)
INK, MINT, LIME, LINE, MUTED = (24, 35, 56), (232, 245, 239), (217, 247, 122), (150, 160, 178), (77, 91, 112)
W = 640
try:
    BOLD = ImageFont.truetype('arialbd.ttf', 17)
    SMALL = ImageFont.truetype('arial.ttf', 12)
except OSError:
    BOLD = SMALL = ImageFont.load_default()


def dashed_circle(d, box, color):
    x0, y0, x1, y1 = box
    for a in range(0, 360, 30):
        d.arc(box, a, a + 15, fill=color, width=2)


def render(demo):
    bounce = demo.get('bounce')
    band = 190 if bounce else 92
    r = 13
    tracks = demo['tracks']
    count = max(len(t['frames']) for t in tracks)
    frames = []
    for f in range(count):
        im = Image.new('RGB', (W, band * len(tracks) + 10), (255, 255, 255))
        d = ImageDraw.Draw(im)
        for ti, t in enumerate(tracks):
            top = ti * band + 5
            d.rounded_rectangle([5, top, W - 5, top + band - 8], radius=10, fill=MINT)
            d.text((18, top + 8), t['label'], font=BOLD, fill=INK)
            floor = top + band - 22
            usable = (band - 62)
            d.line([(24, floor + r), (W - 24, floor + r)], fill=INK, width=3)
            pts = [p if isinstance(p, list) else [p, 0, 1, 1] for p in t['frames']]
            def pos(p):
                return 24 + r + (W - 48 - 2 * r) * p[0] / 100, floor - usable * p[1] / 100
            for i, p in enumerate(pts):
                x, y = pos(p)
                dashed_circle(d, [x - r, y - r, x + r, y + r], LINE)
                d.text((x, y), str(i + 1), font=SMALL, fill=MUTED, anchor='mm')
            p = pts[min(f, len(pts) - 1)]
            x, y = pos(p)
            sx, sy = p[2], p[3]
            # scale from the bottom of the ball so a squash stays on the floor
            d.ellipse([x - r * sx, y + r - 2 * r * sy, x + r * sx, y + r], fill=LIME, outline=INK, width=3)
        d.text((W - 16, 5 + 10), f'Frame {f + 1} of {count}', font=SMALL, fill=MUTED, anchor='ra')
        frames.append(im)
    fps = demo.get('fps', 8)
    durations = [int(1000 / fps)] * count
    durations[-1] = 1200
    frames[0].save(OUT / demo['name'], save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True)


demos = json.loads((ROOT / 'canvas-export' / 'demos.json').read_text(encoding='utf-8'))
for demo in demos:
    render(demo)
print(f'Rendered {len(demos)} demo GIFs into dist/assets/simple/demos/')
