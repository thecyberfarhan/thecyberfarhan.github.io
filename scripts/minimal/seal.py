#!/usr/bin/env python3
"""Draws the wax seal of /minimal/ (public/minimal/seal*.{svg,png}) on a pixel grid.

Only needed when the seal's shape, letters or colours change:
    python3 scripts/minimal/seal.py          needs Pillow, fontTools and brotli
"""
import io, math
from pathlib import Path
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/minimal'
DARK, BASE, LIGHT, PALE = '#5e1712', '#8b2620', '#ab3f34', '#f0cdb4'

font = TTFont(ROOT / 'src/minimal/fonts/pirata-one-400.woff2')
font.flavor = None
buf = io.BytesIO()
font.save(buf)


def letters(size, px, gap):
    """F and H as one bit per pixel, centred on a size by size grid."""
    f = ImageFont.truetype(io.BytesIO(buf.getvalue()), px * 8)
    parts = []
    for ch in 'FH':
        l, t, r, b = f.getbbox(ch)
        im = Image.new('L', (r - l, b - t))
        ImageDraw.Draw(im).text((-l, -t), ch, font=f, fill=255)
        im = im.resize((round(im.width / 8), round(im.height / 8)), Image.BOX)
        parts.append(im)
    w = sum(p.width for p in parts) + gap
    h = max(p.height for p in parts)
    grid = Image.new('L', (size, size))
    x = (size - w) // 2
    for p in parts:
        grid.paste(p, (x, (size - h) // 2 + (h - p.height)))
        x += p.width + gap
    return {(x, y) for x in range(size) for y in range(size) if grid.getpixel((x, y)) > 118}


def seal(size, px, gap, ring=True):
    c = (size - 1) / 2
    mark = letters(size, px, gap)
    cells = {}
    for y in range(size):
        for x in range(size):
            dx, dy = x - c, y - c
            a, d = math.atan2(dy, dx), math.hypot(dx, dy)
            edge = c * (0.93 + 0.045 * math.sin(3 * a + 0.7) + 0.03 * math.sin(7 * a + 2.1))
            if d > edge:
                continue
            lit = (dx + dy) / size  # the light comes from the top left
            col = BASE
            if d > edge - size / 16:
                col = LIGHT if lit < -0.18 else DARK if lit > 0.12 else BASE
            if ring:
                r = c * 0.74
                if abs(d - r) < 0.55:
                    col = DARK if lit < 0.05 else LIGHT
            cells[x, y] = col
    for x, y in mark:
        if (x + 1, y + 1) not in mark and (x + 1, y + 1) in cells:
            cells[x + 1, y + 1] = DARK
    for p in mark:
        cells[p] = PALE
    return cells


def save_svg(cells, size, path, label):
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" shape-rendering="crispEdges" role="img"><title>{label}</title>']
    for col in (BASE, DARK, LIGHT, PALE):
        d = ''
        for y in range(size):
            x = 0
            while x < size:
                n = 0
                while cells.get((x + n, y)) == col:
                    n += 1
                if n:
                    d += f'M{x} {y}h{n}v1h-{n}z'
                x += n or 1
        out.append(f'<path fill="{col}" d="{d}"/>')
    path.write_text(''.join(out) + '</svg>\n')


def save_png(cells, size, scale, path, pad=0, bg=(0, 0, 0, 0)):
    im = Image.new('RGBA', (size, size), bg)
    for (x, y), col in cells.items():
        im.putpixel((x, y), tuple(int(col[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    im = im.resize((size * scale, size * scale), Image.NEAREST)
    full = Image.new('RGBA', (im.width + pad * 2,) * 2, bg)
    full.paste(im, (pad, pad))
    full.save(path, optimize=True)


OUT.mkdir(parents=True, exist_ok=True)
big = seal(44, 26, 1)
save_svg(big, 44, OUT / 'seal.svg', 'Wax seal with the initials FH')
small = seal(24, 16, 0, ring=False)      # the browser tab: no ring, bigger letters
save_svg(small, 24, OUT / 'tab.svg', 'FH')
save_png(small, 24, 2, OUT / 'tab-48.png')
save_png(big, 44, 4, OUT / 'touch-180.png', pad=2, bg=(15, 14, 12, 255))
