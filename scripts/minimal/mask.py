#!/usr/bin/env python3
"""Draws the Mask on the home page of /minimal/ and its tab icon.

    python3 scripts/minimal/mask.py path/to/resumap

The Mask is an original: a hooded figure in a plain cracked mask, modelled here with distance fields and lit
like a photo. The picture is then written in the letters of resumap's own source code, one of nine brightness
classes (l0 to l8) per letter. Needs numpy and Pillow. Writes src/minimal/mask.html and public/minimal/tab*.
"""
import glob, html, os, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
COLS = 124                 # letters per line
CELL = 0.6                 # width / height of one letter: Plex Mono is 0.6 em wide, the line height is 1
W, H = 372, 392            # size of the rendered picture


# ---- distance fields -------------------------------------------------------------------------------------
def v(*a): return np.array(a, float)
def ellipsoid(p, c, r):
    q = (p - v(*c)) / v(*r)
    k = np.linalg.norm(q, axis=-1)
    return k * (k - 1) / (np.linalg.norm(q / v(*r), axis=-1) + 1e-9)
def capsule(p, a, b, r):
    a, b = v(*a), v(*b)
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[..., None]
    return np.linalg.norm(p - a - t * (b - a), axis=-1) - r
def turn(p, axis, deg, c=(0, 0, 0)):
    t = np.radians(deg)
    i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[axis]
    q = p - v(*c)
    o = q.copy()
    o[..., i] = np.cos(t) * q[..., i] + np.sin(t) * q[..., j]
    o[..., j] = -np.sin(t) * q[..., i] + np.cos(t) * q[..., j]
    return o + v(*c)
def join(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)
def cut(a, b, k): return -join(-a, b, k)


# ---- the crack: a jagged line from the top of the mask through one eye to the cheek ----------------------
CRACK = [(.10, .95), (.17, .70), (.08, .56), (.22, .42), (.17, .30), (.26, .16)], [(.29, .02), (.25, -.12), (.36, -.24), (.31, -.36), (.38, -.46)]
BRANCH = [(.08, .56), (-.04, .50), (-.09, .41)], [(.36, -.24), (.45, -.27)]
def line(x, y, pts):
    d = np.full_like(x, 9.)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        ex, ey = bx - ax, by - ay
        t = np.clip(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, np.hypot(x - ax - t * ex, y - ay - t * ey))
    return d


# each part: distance, how bright it is, how shiny
def scene(p):
    p = turn(p, 'y', -11)
    x, y = p[..., 0], p[..., 1]
    head = join(ellipsoid(p, (0, .02, -.05), (.60, .84, .56)), ellipsoid(p, (0, -.45, .05), (.43, .47, .46)), .14)
    face = join(head - .035, ellipsoid(p, (0, -.10, .52), (.085, .24, .15)), .09)
    for s in (-1, 1):
        face = join(face, ellipsoid(p, (.30 * s, -.17, .36), (.16, .12, .12)), .1)      # cheeks
        face = join(face, ellipsoid(p, (.25 * s, .29, .47), (.17, .04, .05)), .13)     # brows
    holes = np.full_like(x, 9.)
    for s in (-1, 1):
        q = turn(p, 'z', 13 * s, (.25 * s, .09, 0))
        holes = np.minimum(holes, ellipsoid(q, (.25 * s, .09, .5), (.205, .125, .6)))
    q = p.copy()
    q[..., 1] -= .62 * x ** 2
    holes = np.minimum(holes, ellipsoid(q, (0, -.50, .5), (.32, .066, .6)))
    face = cut(face, holes, .015)
    face = np.maximum(face, .02 - p[..., 2])
    crack = np.minimum(np.minimum(line(x, y, CRACK[0]) - .032, line(x, y, CRACK[1]) - .026), np.minimum(line(x, y, BRANCH[0]) - .017, line(x, y, BRANCH[1]) - .017))
    hood = join(ellipsoid(p, (0, .12, -.2), (.90, 1.06, .82)), ellipsoid(p, (0, -.8, -.05), (.74, .42, .6)), .25)
    hood = cut(hood, ellipsoid(p, (0, -.02, .6), (.70, .93, .95)), .06)
    body = join(ellipsoid(p, (0, -2.04, -.08), (1.62, .74, .56)), capsule(p, (-1., -1.60, -.1), (1., -1.60, -.1), .34), .3)
    body = join(body, capsule(p, (0, -1.0, -.1), (0, -1.6, -.1), .55), .3)
    folds = .015 * np.sin(y * 8 + x * 5)
    return [(face, np.where(crack < 0, 0., .97), .3), (join(hood, body, .16) + folds, .11, .03), (head + .06, 0., 0.)]


def render(cy=-.10, s=1.04, lamp=(-.34, .36, .85)):
    x, y = np.meshgrid(np.linspace(-s * W / H, s * W / H, W), np.linspace(s, -s, H))
    ro = np.stack([x, y + cy, np.full_like(x, 3.)], -1)
    rd = np.stack([x * .09, y * .09, np.full_like(x, -1.)], -1)
    rd /= np.linalg.norm(rd, axis=-1, keepdims=True)
    dist = lambda p: np.min([q[0] for q in scene(p)], axis=0)
    t = np.zeros_like(x)
    for _ in range(64):
        t = np.minimum(t + dist(ro + rd * t[..., None]) * .72, 9)
    p = ro + rd * t[..., None]
    parts = scene(p)
    d = np.stack([q[0] for q in parts], -1)
    hit = (d.min(-1) < .03) & (t < 8)
    which = d.argmin(-1)
    bright = np.choose(which, [np.broadcast_to(q[1], x.shape) for q in parts])
    shine = np.choose(which, [np.full(x.shape, q[2]) for q in parts])
    e = .004
    n = np.stack([dist(p + e * (np.arange(3) == i)) - dist(p - e * (np.arange(3) == i)) for i in range(3)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
    lamp = v(*lamp) / np.linalg.norm(lamp)
    diffuse = np.clip(n @ lamp, 0, 1)
    shadow, st = np.ones_like(x), np.full_like(x, .06)
    for _ in range(22):
        q = dist(p + n * .02 + lamp * st[..., None])
        shadow = np.minimum(shadow, np.clip(9 * q / st, 0, 1))
        st += np.clip(q, .02, .2)
    ao = np.clip(np.mean([dist(p + n * a) / a for a in (.08, .2, .36)], 0), 0, 1)
    rim = np.clip(n @ v(.93, .25, -.25), 0, 1) ** 1.6
    half = lamp - rd
    half /= np.linalg.norm(half, axis=-1, keepdims=True)
    gloss = np.clip((n * half).sum(-1), 0, 1) ** 42 * shine
    c = bright * (.42 + .62 * diffuse * (.4 + .6 * shadow)) * (.5 + .5 * ao) + bright * .5 * rim * ao + gloss * .7 * shadow * (bright > 0) + .03 * rim * (bright > 0)
    return np.clip(c, 0, 1) ** .62, hit, which == 0


def letters(repo):
    files = [f for f in sorted(glob.glob(os.path.join(repo, '**', '*.py'), recursive=True)) if 'test' not in f]
    code = ''.join(ch for f in files for ch in open(f, encoding='utf8').read() if '!' <= ch <= '~')
    if len(code) < 4000: sys.exit(f'No source code found in {repo}')
    return code


def write(light, hit, code):
    rows = round(COLS * H / W * CELL)
    small = lambda a: np.asarray(Image.fromarray((a * 255).astype('uint8')).resize((COLS, rows), Image.LANCZOS), float) / 255
    L, A = small(light * hit), small(hit.astype(float))
    L = np.clip(L / np.percentile(L[A > .5], 92), 0, 1) ** 1.6
    k, out = 0, []
    for y in range(rows):
        row, cur, buf = '', None, ''
        for x in range(COLS):
            q = None if A[y, x] < .45 or L[y, x] < .05 else int(round(L[y, x] * 8))
            ch = ' ' if q is None else code[k % len(code)]
            k += q is not None
            if q != cur:
                if buf: row += buf if cur is None else f'<i class=l{cur}>{html.escape(buf)}</i>'
                cur, buf = q, ''
            buf += ch
        row += buf if cur is None else f'<i class=l{cur}>{html.escape(buf)}</i>'
        out.append(row.rstrip())
    return '\n'.join(out)


# ---- the tab icon: the same mask, simple enough for 16 pixels, on a 64 unit square -------------------------
def icon():
    ring = lambda cx, cy, rx, ry, a=0., n=28: [(cx + rx * np.cos(t) * np.cos(a) - ry * np.sin(t) * np.sin(a), cy + rx * np.cos(t) * np.sin(a) + ry * np.sin(t) * np.cos(a)) for t in np.linspace(0, 2 * np.pi, n, endpoint=False)]
    face = [(x + (32 - x) * .22 * max(0, (y - 34) / 28), y) for x, y in ring(32, 32, 23, 29, n=48)]
    smile = [(20, 44), (26, 47.5), (32, 48.5), (38, 47.5), (44, 44), (40, 51), (32, 53.5), (24, 51)]
    crack = [(38, 0), (45, 0), (41, 10), (47, 16), (43, 25), (39, 25), (42, 17), (36, 11)]
    holes = [ring(22.5, 29, 7, 4.8, .2), ring(41.5, 29, 7, 4.8, -.2), smile, crack]
    path = lambda pts: 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'z'
    out = os.path.join(ROOT, 'public/minimal')
    os.makedirs(out, exist_ok=True)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M0 0h64v64H0z"/><path fill="#fff" d="{path(face)}"/><path d="{"".join(map(path, holes))}"/></svg>'
    open(os.path.join(out, 'tab.svg'), 'w').write(svg + '\n')
    for name, size, pad in (('tab-48', 48, 0), ('touch-180', 180, 6)):
        k = 16
        im = Image.new('L', (64 * k, 64 * k), 0)
        d = ImageDraw.Draw(im)
        fit = lambda pts: [((pad + x * (64 - 2 * pad) / 64) * k, (pad + y * (64 - 2 * pad) / 64) * k) for x, y in pts]
        d.polygon(fit(face), fill=255)
        for h in holes: d.polygon(fit(h), fill=0)
        im.resize((size, size), Image.LANCZOS).save(os.path.join(out, name + '.png'), optimize=True)


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    light, hit, face = render()
    text = write(light, hit, letters(sys.argv[1]))
    icon()
    open(os.path.join(ROOT, 'src/minimal/mask.html'), 'w', encoding='utf8').write(text)
    if len(sys.argv) > 2: Image.fromarray((light * hit * 255).astype('uint8')).save(sys.argv[2])
    print(len(text), 'bytes,', text.count('<i'), 'runs,', text.count('\n') + 1, 'lines')
