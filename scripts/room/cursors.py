# The computer's mouse pointers, drawn here from plain shapes in the manner of an early 2000s desktop: white with a dark edge and a soft
# shadow. python3 scripts/room/cursors.py   writes public/room/cursors/<name>.png (32 px) and <name>@2x.png
import math, os
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(__file__), '../../public/room/cursors'); K = 16; N = 32
INK, WHITE = (18, 20, 26, 255), (255, 255, 255, 255)

def sheet(): return Image.new('RGBA', (N * K, N * K), (0, 0, 0, 0))
def pts(P): return [(x * K, y * K) for x, y in P]
def shape(im, P, fill=WHITE, edge=INK, w=1.15):
    d = ImageDraw.Draw(im); q = pts(P)
    if w: d.line(q + [q[0], q[1]], fill=edge, width=round(w * 2 * K), joint='curve'); [d.ellipse([x - w * K, y - w * K, x + w * K, y + w * K], fill=edge) for x, y in q]
    d.polygon(q, fill=fill)
def save(im, name, shadow=True):
    if shadow:
        a = im.getchannel('A').filter(ImageFilter.GaussianBlur(0.9 * K)).point(lambda v: int(v * 0.38)); s = Image.new('RGBA', im.size, (0, 0, 0, 255)); s.putalpha(a); base = sheet(); base.paste(s, (round(1.3 * K), round(1.5 * K)), s); base.alpha_composite(im); im = base
    for n, tag in ((N, ''), (N * 2, '@2x')): im.resize((n, n), Image.LANCZOS).save(os.path.join(OUT, name + tag + '.png'), optimize=True)

ARROW = [(2, 2), (2, 19.2), (6.1, 15.5), (8.9, 21.9), (11.9, 20.6), (9.1, 14.4), (14.6, 14.2)]
def arrow(): im = sheet(); shape(im, ARROW); return im
save(arrow(), 'arrow')

# a hand with one finger out
def hand():
    im = sheet(); d = ImageDraw.Draw(im)
    def blob(grow, c):
        def r(x0, y0, x1, y1, q): d.rounded_rectangle([(x0 - grow) * K, (y0 - grow) * K, (x1 + grow) * K, (y1 + grow) * K], radius=(q + grow) * K, fill=c)
        r(8.2, 2.4, 11.4, 17, 1.6); r(11.9, 9.4, 14.9, 17, 1.5); r(15.4, 10.2, 18.3, 18, 1.45); r(18.8, 11.4, 21.5, 19, 1.35); r(8.2, 14, 21.5, 23.4, 3.2)
        a, b = (4.2, 14.2), (9.6, 20.6); w = 1.75 + grow; d.line(pts([a, b]), fill=c, width=round(2 * w * K)); [d.ellipse([(x - w) * K, (y - w) * K, (x + w) * K, (y + w) * K], fill=c) for x, y in (a, b)]
    blob(1.15, INK); blob(0, WHITE)
    for x, y0 in ((11.65, 11), (15.15, 12), (18.55, 13)): d.line(pts([(x, y0), (x, 16.6)]), fill=INK, width=round(0.8 * K))
    d.line(pts([(9.4, 25.4), (20.4, 25.4)]), fill=INK, width=round(1.1 * K)); return im
save(hand(), 'hand')

def text():
    im = sheet(); d = ImageDraw.Draw(im)
    for c, w in ((WHITE, 2.7), (INK, 1.05)):
        q = round(w * K); e = (w - 1.05) / 2
        d.line(pts([(16, 7.6 - e), (16, 24.4 + e)]), fill=c, width=q)
        for y, s in ((7, 1), (25, -1)):
            for k in (-1, 1): d.line(pts([(16, y + s * 0.9), (16 + k * 1.4, y), (16 + k * (4 + e), y)]), fill=c, width=q, joint='curve')
    return im
save(text(), 'text', False)

def turned(P, a): c, s = math.cos(a), math.sin(a); return [(16 + (x - 16) * c - (y - 16) * s, 16 + (x - 16) * s + (y - 16) * c) for x, y in P]
DOUBLE = [(16, 5), (20.6, 10.4), (17.2, 10.4), (17.2, 21.6), (20.6, 21.6), (16, 27), (11.4, 21.6), (14.8, 21.6), (14.8, 10.4), (11.4, 10.4)]
for name, a in (('ns', 0), ('ew', math.pi / 2), ('nesw', math.pi / 4), ('nwse', -math.pi / 4)): im = sheet(); shape(im, turned(DOUBLE, a)); save(im, name)
im = sheet(); H = 1.1; P = []
for q in range(4): P += turned([(16 - H, 16 - H), (16 - H, 9), (12.6, 9), (16, 4.6), (19.4, 9), (16 + H, 9), (16 + H, 16 - H)], q * math.pi / 2)
shape(im, P); save(im, 'move')

def cross():
    im = sheet(); d = ImageDraw.Draw(im)
    for c, w in ((WHITE, 2.8), (INK, 1.1)):
        for a, b in (((16, 5), (16, 13.6)), ((16, 18.4), (16, 27)), ((5, 16), (13.6, 16)), ((18.4, 16), (27, 16))): d.line(pts([a, b]), fill=c, width=round(w * K))
    return im
save(cross(), 'cross', False)

def no():
    im = sheet(); d = ImageDraw.Draw(im); RED = (206, 44, 34, 255)
    for c, w0, r in ((INK, 5.0, 11.2), (RED, 3.0, 10.2)):
        d.ellipse([(16 - r) * K, (16 - r) * K, (16 + r) * K, (16 + r) * K], outline=c, width=round(w0 * K)); q = r * 0.62; d.line(pts([(16 - q, 16 - q), (16 + q, 16 + q)]), fill=c, width=round((w0 - 0.4) * K))
    return im
save(no(), 'no')

# the hourglass: the sand runs down in six steps, then the glass turns over
SAND, GLASS, WOOD = (226, 172, 74, 255), (236, 244, 250, 255), (46, 92, 190, 255)
def glass(t, turn=0.0):
    im = sheet(); d = ImageDraw.Draw(im); L = [(10.4, 7.6), (21.6, 7.6), (21.2, 11.4), (17, 16), (21.2, 20.6), (21.6, 24.4), (10.4, 24.4), (10.8, 20.6), (15, 16), (10.8, 11.4)]; shape(im, L, GLASS, INK, 0.95)
    def w(y): return 5.2 if abs(y - 16) > 4.6 else 0.7 + abs(y - 16) * 0.95
    top, low = 9 + 6.4 * t, 24.4 - 6.2 * t
    if t < 0.97: d.polygon(pts([(16 - w(top) + .5, top), (16 + w(top) - .5, top), (16 + .5, 15.8), (16 - .5, 15.8)] if top > 11.4 else [(11.3, top), (20.7, top), (20.4, 11.4), (16.5, 15.8), (15.5, 15.8), (11.6, 11.4)]), fill=SAND)
    if 0 < t < 0.97: d.line(pts([(16, 15.5), (16, 24)]), fill=SAND, width=round(0.8 * K))
    if t > 0: d.polygon(pts([(11.2, 24.4), (16 - 2.6 * t, low + 1.2), (16, low), (16 + 2.6 * t, low + 1.2), (20.8, 24.4)]), fill=SAND)
    for y in (5.6, 24.4): d.rounded_rectangle([8 * K, y * K, 24 * K, (y + 2) * K], radius=0.7 * K, fill=WOOD, outline=INK, width=round(0.85 * K))
    return im.rotate(-turn, Image.BICUBIC) if turn else im
FR = [(0, 0), (0.2, 0), (0.4, 0), (0.6, 0), (0.8, 0), (1, 0), (1, 45), (1, 90), (1, 135)]
for i, (t, a) in enumerate(FR): save(glass(t, a), f'wait{i}')
# working in the background: the arrow with a small hourglass beside it
for i, (t, a) in enumerate(FR): im = arrow(); g = glass(t, a).resize((18 * K, 18 * K), Image.LANCZOS); im.alpha_composite(g, (13 * K, 5 * K)); save(im, f'busy{i}')
