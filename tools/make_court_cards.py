"""Build court-card art (J/Q/K) for all four suits from one source card.

The source is a single suit (e.g. Jack of Spades). For every other suit this erases
the suit marks (two corner index marks and two large marks), draws the target suit
in the same boxes (bottom marks upside down), and recolors the rank letters when
the target's color differs (red vs black). Output is padded to 5:7, 640x896 JPEG.

usage: python -I tools/make_court_cards.py RANK SRC_SUIT SRC.jpg OUTDIR
  RANK: J, Q or K. Mark boxes are found automatically in the two index corners.
Writes OUTDIR/<rank>-<S|H|D|C>.jpg (lowercase rank name: jack/queen/king).
"""
import re
import sys
from collections import deque
from PIL import Image, ImageDraw, ImageFilter

RANK, SRC_SUIT, SRC, OUT = sys.argv[1:5]
NAME = {'J': 'jack', 'Q': 'queen', 'K': 'king'}[RANK]
RED_SUITS = 'HD'
BLACK = (30, 30, 32)

PATHS = {
    'S': ['M50 3 C 78 28, 96 42, 96 60 C 96 74, 85 82, 73 82 C 63 82, 56 77, 53 71 C 54 81, 58 89, 67 97 L 33 97 C 42 89, 46 81, 47 71 C 44 77, 37 82, 27 82 C 15 82, 4 74, 4 60 C 4 42, 22 28, 50 3 Z'],
    'H': ['M50 90 C 22 66, 4 50, 4 30 C 4 14, 16 4, 29 4 C 39 4, 46 10, 50 19 C 54 10, 61 4, 71 4 C 84 4, 96 14, 96 30 C 96 50, 78 66, 50 90 Z'],
    'D': ['M50 2 L 86 50 L 50 98 L 14 50 Z'],
    'C': ['M47 55 C 46 76, 41 88, 32 97 L 68 97 C 59 88, 54 76, 53 55 Z'],
}
CIRCLES = {'C': [(50, 27, 21), (26, 58, 21), (74, 58, 21), (50, 52, 12)]}

src_red = SRC_SUIT in RED_SUITS


def ink(p):
    """How strongly a pixel belongs to the source's suit ink (0 = paper)."""
    if src_red:
        return max(0, p[0] - max(p[1], p[2])) if p[0] > 100 else 0
    return max(0, 255 - sum(p) // 3)


STRONG, SOFT = (70, 25) if src_red else (175, 50)   # core ink / soft edge thresholds


def blobs(img, box, minarea=600):
    px = img.load(); x0, y0, x1, y1 = box; seen = set(); out = []
    for y in range(y0, y1):
        for x in range(x0, x1):
            if (x, y) in seen or ink(px[x, y]) < STRONG:
                continue
            q = deque([(x, y)]); seen.add((x, y)); n = 0; b = [x, y, x, y]
            while q:
                cx, cy = q.popleft(); n += 1
                b = [min(b[0], cx), min(b[1], cy), max(b[2], cx), max(b[3], cy)]
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if x0 <= nx < x1 and y0 <= ny < y1 and (nx, ny) not in seen and ink(px[nx, ny]) >= STRONG:
                        seen.add((nx, ny)); q.append((nx, ny))
            if n >= minarea:
                out.append((n, tuple(b)))
    return out


def find_marks(img):
    """Return (letters, marks) where marks are [(box, upside_down)]. Index column is the narrow left/right strip."""
    W, H = img.size
    letters, marks = [], []
    for corner, region in (('top', (0, 0, 340, 340)), ('bot', (W - 340, H - 370, W, H))):
        found = [b for n, b in blobs(img, region) if (b[2] - b[0]) < 200 and (b[3] - b[1]) < 220]
        if corner == 'top':
            col = [b for b in found if b[0] < 130]               # index column on the left
            big = [b for b in found if b[0] >= 130]
            col.sort(key=lambda b: b[1]); letters.append(col[0]); marks.append((col[1], False))
        else:
            col = [b for b in found if b[2] > W - 130]           # index column on the right
            big = [b for b in found if b[2] <= W - 130]
            col.sort(key=lambda b: b[1]); marks.append((col[0], True)); letters.append(col[1])
        big.sort(key=lambda b: -(b[2] - b[0]) * (b[3] - b[1]))  # largest is the suit (skips roses, gems)
        marks.append((big[0], corner == 'bot'))
    return letters, marks


def flatten(d):
    pts, cur, out = [], (0, 0), []
    toks = re.findall(r'[MCLZ]|-?\d+(?:\.\d+)?', d)
    i, cmd = 0, None
    while i < len(toks):
        t = toks[i]
        if t in 'MCLZ':
            cmd = t; i += 1
            if cmd == 'Z':
                out.append(pts); pts = []
            continue
        if cmd == 'M':
            cur = (float(toks[i]), float(toks[i + 1])); pts = [cur]; i += 2
        elif cmd == 'L':
            cur = (float(toks[i]), float(toks[i + 1])); pts.append(cur); i += 2
        elif cmd == 'C':
            c1 = (float(toks[i]), float(toks[i + 1])); c2 = (float(toks[i + 2]), float(toks[i + 3]))
            p = (float(toks[i + 4]), float(toks[i + 5])); i += 6
            for k in range(1, 21):
                s = k / 20
                pts.append(tuple((1 - s) ** 3 * a + 3 * (1 - s) ** 2 * s * b + 3 * (1 - s) * s * s * c + s ** 3 * e
                                 for a, b, c, e in zip(cur, c1, c2, p)))
            cur = p
    if pts:
        out.append(pts)
    return out


def suit_mask(suit, w, h, flip):
    polys = [p for d in PATHS[suit] for p in flatten(d)]
    circles = CIRCLES.get(suit, [])
    xs = [x for p in polys for x, _ in p] + [c[0] - c[2] for c in circles] + [c[0] + c[2] for c in circles]
    ys = [y for p in polys for _, y in p] + [c[1] - c[2] for c in circles] + [c[1] + c[2] for c in circles]
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    S = 4
    scale = min(w / (maxx - minx), h / (maxy - miny)) * S
    ox = (w * S - (maxx - minx) * scale) / 2 - minx * scale
    oy = (h * S - (maxy - miny) * scale) / 2 - miny * scale
    m = Image.new('L', (w * S, h * S), 0)
    d = ImageDraw.Draw(m)
    for p in polys:
        d.polygon([(x * scale + ox, y * scale + oy) for x, y in p], fill=255)
    for cx, cy, r in circles:
        d.ellipse([cx * scale + ox - r * scale, cy * scale + oy - r * scale,
                   cx * scale + ox + r * scale, cy * scale + oy + r * scale], fill=255)
    m = m.resize((w, h), Image.LANCZOS)
    return m.rotate(180) if flip else m


def mark_pixels(img, box, pad=4):
    px = img.load(); x0, y0, x1, y1 = box
    X0, Y0, X1, Y1 = x0 - pad, y0 - pad, x1 + pad, y1 + pad
    seeds = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1) if ink(px[x, y]) >= STRONG]
    seen, q = set(seeds), deque(seeds)
    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if X0 <= nx <= X1 and Y0 <= ny <= Y1 and (nx, ny) not in seen and ink(px[nx, ny]) >= SOFT:
                seen.add((nx, ny)); q.append((nx, ny))
    return seen


def paper_color(img, box, pad=10, skip=()):
    """Median paper color in a ring around box (outside the mark itself)."""
    x0, y0, x1, y1 = box
    skip = set(skip)
    vals = []
    for y in range(max(0, y0 - pad), min(img.height, y1 + pad)):
        for x in range(max(0, x0 - pad), min(img.width, x1 + pad)):
            if (x, y) in skip:
                continue
            p = img.getpixel((x, y))
            if sum(p) / 3 > 200 and ink(p) < SOFT:
                vals.append(p)
    vals.sort(key=sum)
    return vals[len(vals) // 2]


def ink_amount(p, paper, inkc):
    """0..1: where p sits between the paper color and the ink color."""
    d = [i - q for i, q in zip(inkc, paper)]
    n = sum(v * v for v in d) or 1
    return max(0.0, min(1.0, sum((a - q) * v for a, q, v in zip(p, paper, d)) / n))


def ink_color(img, box):
    px = [img.getpixel((x, y)) for y in range(box[1], box[3]) for x in range(box[0], box[2])]
    px = [p for p in px if ink(p) >= STRONG + 20] or px
    px.sort(key=sum)
    return px[len(px) // 2]


def build(target, letters, marks):
    img = Image.open(SRC).convert('RGB')
    red = ink_color(img, marks[1][0]) if src_red else (176, 28, 38)
    color = red if target in RED_SUITS else BLACK
    if target != SRC_SUIT:
        for box, flip in marks:
            pix = mark_pixels(img, box)
            paper = paper_color(img, box, skip=pix)
            erase = Image.new('L', img.size, 0); ep = erase.load()
            for x, y in pix:
                ep[x, y] = 255
            erase = erase.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))
            grain = Image.merge('RGB', [Image.effect_noise(img.size, 3).point(lambda v, c=c: max(0, min(255, c + v - 128)))
                                        for c in paper])   # faint paper grain so the patch isn't flat
            img = Image.composite(grain, img, erase)
            x0, y0, x1, y1 = box
            w, h = x1 - x0 + 1, y1 - y0 + 1
            img.paste(Image.new('RGB', (w, h), color), (x0, y0), suit_mask(target, w, h, flip))
        if (target in RED_SUITS) != src_red:
            px = img.load()
            for box in letters:
                pix = mark_pixels(img, box, pad=3)
                paper = paper_color(img, box, skip=pix)
                inkc = ink_color(img, box)
                for x, y in pix:
                    a = ink_amount(px[x, y], paper, inkc)
                    px[x, y] = tuple(round(p * (1 - a) + c * a) for p, c in zip(paper, color))
    W, H = img.size
    nw = round(H * 5 / 7)
    canvas = Image.new('RGB', (nw, H), paper_color(img, (0, 0, 20, H)))
    canvas.paste(img, ((nw - W) // 2, 0))
    canvas.resize((640, 896), Image.LANCZOS).save(f'{OUT}/{NAME}-{target}.jpg', quality=84, optimize=True, progressive=True)


src_img = Image.open(SRC).convert('RGB')
letters, marks = find_marks(src_img)
print(NAME, 'letters', letters, 'marks', marks)
for s in 'SHDC':
    build(s, letters, marks)
print('ok')
