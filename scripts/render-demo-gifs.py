"""Render each lesson demo as an animated GIF for Canvas, which cannot run the page script.
A demo with a `guide` also gets a 1920x1080 draw-over PNG (a download students put on a locked
layer in their app) and a 640x360 card preview.
Reads canvas-export/demos.json (written by scripts/build-lessons.mjs). Needs Pillow.
    python scripts/render-demo-gifs.py
"""
import json, math, pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
GIFS = DIST / 'assets' / 'simple' / 'demos'
GIFS.mkdir(parents=True, exist_ok=True)
INK, MINT, LIME, LINE, MUTED = (24, 35, 56), (232, 245, 239), (217, 247, 122), (150, 160, 178), (77, 91, 112)
VIOLET, BLOCK, WHITE = (101, 55, 168), (201, 215, 227), (255, 255, 255)


def font(size, bold=False):
    try:
        return ImageFont.truetype('arialbd.ttf' if bold else 'arial.ttf', size)
    except OSError:
        return ImageFont.load_default()


def norm(frames):
    return [p if isinstance(p, list) else [p, 0, 1, 1] for p in frames]


def drawings(pts):
    """Positions that start a new drawing (a held drawing repeats the frame before)."""
    return [p for i, p in enumerate(pts) if i == 0 or p != pts[i - 1]]


def dashed_circle(d, box, color, width):
    for a in range(0, 360, 30):
        d.arc(box, a, a + 15, fill=color, width=width)


def draw_track(d, t, box, s, current=None, ghost_fill=None):
    """Draw one track inside box = (x0, y0, x1, y1). s scales sizes (1 for GIF, 3 for guides)."""
    x0, y0, x1, y1 = box
    r = 13 * s
    floor = y1 - 14 * s
    left, right = x0 + 19 * s + r, x1 - 19 * s - r
    usable = (y1 - y0) - 54 * s
    pos = lambda p: (left + (right - left) * p[0] / 100, floor - r - usable * p[1] / 100)
    d.line([(x0 + 19 * s, floor), (x1 - 19 * s, floor)], fill=INK, width=3 * s)
    if t.get('block'):
        b0, b1, h = t['block']
        d.rectangle([left + (right - left) * b0 / 100, floor - usable * h / 100, left + (right - left) * b1 / 100, floor], fill=BLOCK, outline=INK, width=2 * s)
    if t.get('mark') is not None:
        mx = left + (right - left) * t['mark'] / 100
        d.rectangle([mx - 4 * s, floor - 2 * s, mx + 4 * s, floor + 9 * s], fill=VIOLET)
    pts = norm(t['frames'])
    for i, p in enumerate(drawings(pts)):
        x, y = pos(p)
        if ghost_fill:
            d.ellipse([x - r, y - r, x + r, y + r], fill=ghost_fill, outline=INK, width=2 * s)
        else:
            dashed_circle(d, [x - r, y - r, x + r, y + r], LINE, 2 * s)
        d.text((x, y), str(i + 1), font=font(12 * s, bool(ghost_fill)), fill=INK if ghost_fill else MUTED, anchor='mm')
    if current is not None:
        p = pts[min(current, len(pts) - 1)]
        x, y = pos(p)
        sx, sy = p[2], p[3]
        d.ellipse([x - r * sx, y + r - 2 * r * sy, x + r * sx, y + r], fill=LIME, outline=INK, width=3 * s)


def render_gif(demo):
    band = 190 if demo.get('bounce') else 92
    tracks = demo['tracks']
    count = max(len(t['frames']) for t in tracks)
    frames = []
    for f in range(count):
        im = Image.new('RGB', (640, band * len(tracks) + 10), WHITE)
        d = ImageDraw.Draw(im)
        for ti, t in enumerate(tracks):
            top = ti * band + 5
            d.rounded_rectangle([5, top, 635, top + band - 8], radius=10, fill=MINT)
            d.text((18, top + 8), t['label'], font=font(17, True), fill=INK)
            draw_track(d, t, (5, top + 22, 635, top + band - 8), 1, current=f)
        d.text((624, 15), f'Frame {f + 1} of {count}', font=font(12), fill=MUTED, anchor='ra')
        frames.append(im)
    durations = [int(1000 / demo.get('fps', 8))] * count
    durations[-1] = 1200
    frames[0].save(GIFS / demo['name'], save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True)


def render_guide(demo):
    g = demo['guide']
    W, H = 1920, 1080
    im = Image.new('RGB', (W, H), WHITE)
    d = ImageDraw.Draw(im)
    d.text((80, 50), g['title'], font=font(48, True), fill=INK)
    d.text((80, 115), g.get('note', 'Draw one drawing on each numbered circle. Lock this layer, then hide it before you export.'), font=font(30), fill=MUTED)
    tracks = demo['tracks']
    top, gap = 190, 30
    band = (H - top - 40 - gap * (len(tracks) - 1)) / len(tracks)
    for ti, t in enumerate(tracks):
        y0 = top + ti * (band + gap)
        d.text((80, y0), f"{t['label']}{': ' + t['note'] if t.get('note') else ''}", font=font(34, True), fill=INK)
        draw_track(d, t, (60, y0 + 40, W - 60, y0 + band), 3, ghost_fill=WHITE)
    out = DIST / 'templates' / demo['course'] / f"{g['key']}-1920x1080.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, optimize=True)
    im.resize((640, 360), Image.LANCZOS).save(DIST / 'assets' / 'simple' / f"{g['key']}.webp", quality=88)


demos = json.loads((ROOT / 'canvas-export' / 'demos.json').read_text(encoding='utf-8'))
guides = 0
for demo in demos:
    render_gif(demo)
    if demo.get('guide'):
        render_guide(demo)
        guides += 1
print(f'Rendered {len(demos)} demo GIFs and {guides} draw-over guides.')
