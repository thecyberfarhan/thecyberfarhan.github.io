"""Draws the minimal site's tab icon and its link preview pictures into public/minimal/.

    python3 scripts/minimal/look.py      (needs Pillow, fonttools and brotli)

The icon is an F in eight by eight squares on the marker yellow, so it is sharp at 16 pixels.
"""
import io
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT, FONTS = ROOT / "public/minimal", ROOT / "src/minimal/fonts"
MARK, INK, BLACK = "#ffe14d", "#f2f2f0", "#000000"

F = ["........",
     "..#####.",
     "..##....",
     "..####..",
     "..##....",
     "..##....",
     "..##....",
     "........"]


def icon(size: int) -> Image.Image:
    cell = size // 8
    edge = (size - cell * 8) // 2
    img = Image.new("RGB", (size, size), MARK)
    draw = ImageDraw.Draw(img)
    for y, row in enumerate(F):
        for x, c in enumerate(row):
            if c == "#":
                left, top = edge + x * cell, edge + y * cell
                draw.rectangle((left, top, left + cell - 1, top + cell - 1), fill=BLACK)
    return img


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    ttf, data = TTFont(FONTS / f"{name}.woff2"), io.BytesIO()
    ttf.flavor = None
    ttf.save(data)
    data.seek(0)
    return ImageFont.truetype(data, size)


def preview() -> Image.Image:
    img = Image.new("RGB", (1200, 630), BLACK)
    draw = ImageDraw.Draw(img)
    name, text = font("departure-mono-400", 198), font("ibm-plex-sans-400", 46)
    x, first, second = 72, 214, 424  # the two baselines
    draw.text((x, first), "Farhan", font=name, fill=INK, anchor="ls")
    box = draw.textbbox((x, second), "Hussain", font=name, anchor="ls")
    draw.rectangle((0, box[1] - 26, box[2] + 26, box[3] + 26), fill=MARK)
    draw.text((x, second), "Hussain", font=name, fill=BLACK, anchor="ls")
    draw.text((x, 548), "Penetration tester for web apps and APIs", font=text, fill=INK, anchor="ls")
    return img


def card(title: str, line: str) -> Image.Image:
    """The picture of one section: his name small, the section in the marker yellow, one line below."""
    img = Image.new("RGB", (1200, 630), BLACK)
    draw = ImageDraw.Draw(img)
    size = next(s for s in (198, 176, 154, 132, 110) if font("departure-mono-400", s).getlength(title) <= 1010)
    small, big, text = font("departure-mono-400", 66), font("departure-mono-400", size), font("ibm-plex-sans-400", 46)
    x, base = 72, 400
    draw.text((x, 150), "Farhan Hussain", font=small, fill=INK, anchor="ls")
    box = draw.textbbox((x, base), title, font=big, anchor="ls")
    top = draw.textbbox((x, base), "H", font=big, anchor="ls")[1]
    draw.rectangle((0, top - 26, box[2] + 26, max(box[3], base) + 26), fill=MARK)
    draw.text((x, base), title, font=big, fill=BLACK, anchor="ls")
    draw.text((x, 548), line, font=text, fill=INK, anchor="ls")
    return img


CARDS = {
    "writeups": ("Writeups", "How I got in, step by step"),
    "projects": ("Projects", "Security tools I wrote or fixed"),
    "achievements": ("Achievements", "Certificates, a CTF win and open source, with proof"),
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    path = "".join(f"M{x} {y}h1v1h-1z" for y, row in enumerate(F) for x, c in enumerate(row) if c == "#")
    (OUT / "icon.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges">'
        f'<path fill="{MARK}" d="M0 0h8v8H0z"/><path d="{path}"/></svg>\n')
    icon(32).save(OUT / "icon-32.png", optimize=True)
    icon(180).save(OUT / "icon-180.png", optimize=True)
    preview().save(OUT / "preview.jpg", quality=92, subsampling=0, optimize=True)
    for name, (title, line) in CARDS.items():
        card(title, line).save(OUT / f"preview-{name}.jpg", quality=92, subsampling=0, optimize=True)


if __name__ == "__main__":
    main()
