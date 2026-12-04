"""Build the site's optimised images from the club's original photos.

Usage:
  python3 scripts/process-images.py <photos-dir> <crest.png|webp>

<photos-dir> is the Google Drive export (IMG_*.JPG plus an `edited/` folder).
Outputs go to public/img (photos), public/ (favicons) and public/og.jpg.
To add a photo, add a line to PHOTOS below and re-run.
"""
import os, sys
from PIL import Image, ImageOps, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "img")

# slug -> source file (relative to photos dir)
PHOTOS = {
    "team-photo": "IMG_5576.JPG",
    "celebration": "IMG_5561.JPG",
    "handshakes": "IMG_5565.JPG",
    "bench": "IMG_5541.JPG",
    "walkout": "IMG_5495.JPG",
    "warmup-strike": "IMG_5600.JPG",
    "huddle": "IMG_5579.JPG",
    "corner-kick": "IMG_5584.JPG",
    "kit": "IMG_5516.JPG",
    "tunnel": "IMG_5545.JPG",
    "coach-touchline": "edited/gyjf (10 of 43).jpg",
    "keeper-save": "edited/gyjf (28 of 43).jpg",
    "focus-bw": "edited/gyjf (1 of 43).jpg",
    "staff-bw": "edited/gyjf (24 of 43).jpg",
    "strike-37": "edited/gyjf (37 of 43).jpg",
    "strike-42": "edited/gyjf (42 of 43).jpg",
    "strike-25": "edited/gyjf (25 of 43).jpg",
    "dribble-21": "edited/gyjf (21 of 43).jpg",
    "run-39": "edited/gyjf (39 of 43).jpg",
    "pass-12": "edited/gyjf (12 of 43).jpg",
    "shot-32": "edited/gyjf (32 of 43).jpg",
    "duel-17": "edited/gyjf (17 of 43).jpg",
}


def save(im, path, q=78):
    im.save(path, "WEBP", quality=q, method=6)


def photos(src):
    os.makedirs(OUT, exist_ok=True)
    for slug, rel in PHOTOS.items():
        im = ImageOps.exif_transpose(Image.open(os.path.join(src, rel))).convert("RGB")
        land = im.width > im.height
        for w in ((2400, 1200) if land else (1200, 640)):
            r = im.copy()
            r.thumbnail((w, w * 2))
            save(r, os.path.join(OUT, f"{slug}-{w}.webp"))
        print(slug, im.size)


def crest(path):
    c = Image.open(path).convert("RGBA")
    for w, name in ((560, "crest.webp"), (160, "crest-160.webp")):
        r = c.copy(); r.thumbnail((w, w * 2)); save(r, os.path.join(OUT, name), 90)
    c.save(os.path.join(OUT, "crest.png"))

    def square(size, pad, bg=None):
        s = Image.new("RGBA", (size, size), bg or (0, 0, 0, 0))
        r = c.copy(); r.thumbnail((size - 2 * pad, size - 2 * pad))
        s.alpha_composite(r, ((size - r.width) // 2, (size - r.height) // 2))
        return s

    pub = os.path.join(ROOT, "public")
    square(32, 1).save(os.path.join(pub, "favicon-32.png"))
    square(512, 24).save(os.path.join(pub, "icon-512.png"))
    square(180, 14, (232, 197, 42, 255)).convert("RGB").save(os.path.join(pub, "apple-touch-icon.png"))
    square(48, 2).save(os.path.join(pub, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])

    # Open Graph image: gold field, maroon stripes, crest, WE ARE SCB
    og = Image.new("RGB", (1200, 630), (232, 197, 42))
    d = ImageDraw.Draw(og)
    maroon = (128, 23, 62)
    for i, (y, h, l) in enumerate([(40, 26, 300), (150, 34, 380), (290, 22, 250), (390, 34, 400), (520, 24, 260), (590, 28, 330)]):
        d.polygon([(0, y), (l, y + h // 2), (0, y + h)], fill=maroon)
        d.polygon([(1200, y + 20), (1200 - l, y + 20 + h // 2), (1200, y + 20 + h)], fill=maroon)
    r = c.copy(); r.thumbnail((360, 430))
    og.paste(r, ((1200 - r.width) // 2, 40), r)
    try:
        f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 64)
    except OSError:
        f = ImageFont.load_default()
    t = "WE ARE SCB"
    tw = d.textlength(t, font=f)
    d.text(((1200 - tw) / 2, 500), t, font=f, fill=maroon)
    og.save(os.path.join(pub, "og.jpg"), quality=86)


if __name__ == "__main__":
    photos(sys.argv[1])
    crest(sys.argv[2])
