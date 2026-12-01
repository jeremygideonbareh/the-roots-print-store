"""Print artwork for the 3D product mockups, all in The Roots' own brand.

Writes PNG textures to tools/art/, which tools/render_products.py wraps onto Blender models.
Nothing here comes from the reference site; designs are generic samples ("Your brand", "Event pass").
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tools', 'art')
os.makedirs(OUT, exist_ok=True)
LOGO_INK = Image.open(os.path.join(ROOT, 'public', 'img', 'logo-ink.png')).convert('RGBA')
LOGO_LIGHT = Image.open(os.path.join(ROOT, 'public', 'img', 'logo-light.png')).convert('RGBA')

PLUM = (61, 41, 69)
PLUM2 = (94, 68, 103)
UMBER = (92, 62, 54)
CLAY = (180, 96, 63)
OAT = (239, 232, 223)
INK = (45, 35, 48)
MOSS = (92, 104, 76)
KRAFT = (196, 160, 118)

F = 'C:/Windows/Fonts/'
def font(name, size):
    for n in name.split('|'):
        try:
            return ImageFont.truetype(F + n, size)
        except OSError:
            continue
    return ImageFont.load_default()

SERIF_B = 'georgiab.ttf|georgia.ttf'
SERIF_I = 'georgiai.ttf|georgia.ttf'
SANS = 'segoeui.ttf|arial.ttf'
SANS_B = 'segoeuib.ttf|arialbd.ttf'


def logo(light, width):
    src = LOGO_LIGHT if light else LOGO_INK
    h = int(src.height * width / src.width)
    return src.resize((width, h), Image.LANCZOS)


def paste_center(im, overlay, cx, cy):
    im.alpha_composite(overlay, (int(cx - overlay.width / 2), int(cy - overlay.height / 2)))


def roots(draw, w, h, color, seed=3, n=7, width=4, top=True):
    """Branching root lines, the brand's motif."""
    r = random.Random(seed)
    def grow(x, y, a, length, depth):
        pts = [(x, y)]
        for _ in range(10):
            a += (r.random() - 0.5) * 0.4 + (math.pi / 2 - a) * 0.08
            x += math.cos(a) * length / 10
            y += math.sin(a) * length / 10
            pts.append((x, y))
        draw.line(pts, fill=color, width=max(1, width - depth), joint='curve')
        if depth < 4:
            for k in range(2):
                grow(x, y, a + (k - 0.5) * 0.9, length * 0.7, depth + 1)
    for i in range(n):
        grow(w * (i + 0.5) / n, -10 if top else h * 0.2, math.pi / 2, h * 0.28, 0)


def ring_text(im, text, cx, cy, radius, fnt, fill):
    d = ImageDraw.Draw(im)
    total = sum(d.textlength(c, font=fnt) for c in text)
    ang = -math.pi / 2 - (total / radius) / 2
    for c in text:
        cw = d.textlength(c, font=fnt)
        a = ang + (cw / 2) / radius
        glyph = Image.new('RGBA', (int(cw * 2 + 20), int(fnt.size * 2)), (0, 0, 0, 0))
        ImageDraw.Draw(glyph).text((glyph.width / 2, glyph.height / 2), c, font=fnt, fill=fill, anchor='mm')
        glyph = glyph.rotate(-math.degrees(a + math.pi / 2), resample=Image.BICUBIC, expand=True)
        x = cx + math.cos(a) * radius
        y = cy + math.sin(a) * radius
        im.alpha_composite(glyph, (int(x - glyph.width / 2), int(y - glyph.height / 2)))
        ang += cw / radius


def sticker(name, bg, light_logo, ring_col):
    S = 1024
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, S - 1, S - 1), fill=bg + (255,))
    d.ellipse((60, 60, S - 61, S - 61), outline=ring_col + (255,), width=6)
    paste_center(im, logo(light_logo, 560), S / 2, S / 2 + 10)
    ring_text(im, 'PRINTED IN SHILLONG  ·  KI THIED TYNRAI  ·', S / 2, S / 2, 400, font(SANS_B, 46), ring_col + (255,))
    im.save(os.path.join(OUT, name))
    return im


def flat(name, w, h, bg):
    im = Image.new('RGBA', (w, h), bg + (255,))
    return im, ImageDraw.Draw(im)


def save(im, name):
    im.convert('RGB').save(os.path.join(OUT, name), quality=92)


# --- stickers ---
st = [
    sticker('sticker_plum.png', PLUM, True, OAT),
    sticker('sticker_clay.png', CLAY, True, OAT),
    sticker('sticker_oat.png', OAT, False, PLUM2),
    sticker('sticker_moss.png', MOSS, True, OAT),
]

# --- sticker sheet (kiss-cut) ---
im, d = flat('sheet', 1240, 1748, (250, 248, 245))
for row in range(4):
    for col in range(3):
        s = st[(row + col) % 4].resize((330, 330), Image.LANCZOS)
        x, y = 70 + col * 380, 110 + row * 400
        d.ellipse((x - 8, y - 8, x + 338, y + 338), outline=(200, 194, 188, 255), width=3)
        im.alpha_composite(s, (x, y))
save(im, 'sheet.png')

# --- business card front/back ---
im, d = flat('card_front', 1050, 600, PLUM)
roots(d, 1050, 600, PLUM2 + (255,), seed=5, n=9, width=5)
paste_center(im, logo(True, 560), 525, 300)
save(im, 'card_front.png')
im, d = flat('card_back', 1050, 600, OAT)
paste_center(im, logo(False, 300), 210, 110)
d.text((70, 300), 'Events · Photo / Video · Live Streaming', font=font(SANS_B, 34), fill=INK)
d.text((70, 345), 'Social Media · Design · Print', font=font(SANS_B, 34), fill=INK)
d.line((70, 410, 980, 410), fill=CLAY, width=4)
d.text((70, 440), 'therootsshillong@gmail.com', font=font(SANS, 32), fill=INK)
d.text((70, 485), '+91 89748 94165  ·  Mawlai, Shillong', font=font(SANS, 32), fill=INK)
save(im, 'card_back.png')

# --- letterhead + envelope ---
im, d = flat('letterhead', 1240, 1754, (252, 250, 247))
paste_center(im, logo(False, 360), 260, 150)
d.rectangle((0, 290, 1240, 296), fill=CLAY)
r = random.Random(2)
for i in range(22):
    y = 420 + i * 46
    w = 900 if i % 6 != 5 else r.randint(300, 600)
    d.rounded_rectangle((120, y, 120 + w, y + 14), 7, fill=(214, 208, 212))
d.rectangle((0, 1660, 1240, 1754), fill=PLUM)
d.text((120, 1690), 'therootsshillong@gmail.com   ·   +91 89748 94165   ·   Umshing Umjapung, Mawlai, Shillong', font=font(SANS, 26), fill=OAT)
save(im, 'letterhead.png')
im, d = flat('envelope', 2200, 1100, (248, 245, 240))
paste_center(im, logo(False, 360), 290, 180)
d.rectangle((0, 1040, 2200, 1100), fill=PLUM)
save(im, 'envelope.png')

# --- ID card / event pass ---
im, d = flat('idcard', 640, 1010, (250, 248, 245))
d.rectangle((0, 0, 640, 330), fill=PLUM)
roots(d, 640, 330, PLUM2 + (255,), seed=9, n=5, width=4)
paste_center(im, logo(True, 360), 320, 150)
d.text((320, 280), 'EVENT PASS · 2026', font=font(SANS_B, 34), fill=OAT, anchor='mm')
d.rounded_rectangle((200, 370, 440, 610), 24, fill=(222, 214, 208))
d.ellipse((275, 410, 365, 500), fill=(196, 186, 180))
d.rounded_rectangle((240, 510, 400, 600), 40, fill=(196, 186, 180))
d.text((320, 680), 'YOUR NAME', font=font(SANS_B, 54), fill=INK, anchor='mm')
d.text((320, 740), 'Delegate', font=font(SANS, 38), fill=CLAY, anchor='mm')
for i in range(40):
    x = 120 + i * 10
    d.rectangle((x, 840, x + (3 if i % 3 else 6), 930), fill=INK)
d.rectangle((0, 970, 640, 1010), fill=CLAY)
d.ellipse((290, 22, 350, 82), fill=(250, 248, 245))
save(im, 'idcard.png')

# --- booklet cover ---
im = Image.new('RGBA', (1240, 1754))
g = ImageDraw.Draw(im)
for y in range(1754):
    t = y / 1754
    c = tuple(int(PLUM[k] + (UMBER[k] - PLUM[k]) * t) for k in range(3))
    g.line((0, y, 1240, y), fill=c + (255,))
roots(g, 1240, 1754, (255, 255, 255, 40), seed=11, n=8, width=6)
g.text((110, 900), 'EVENT', font=font(SANS_B, 150), fill=OAT)
g.text((110, 1050), 'HANDBOOK', font=font(SANS_B, 150), fill=OAT)
g.text((110, 1240), 'Programme · Committees · Venues', font=font(SANS, 46), fill=(239, 232, 223, 200))
paste_center(im, logo(True, 360), 290, 1560)
save(im, 'booklet.png')

# --- poster ---
im, d = flat('poster', 1240, 1754, OAT)
d.rectangle((0, 0, 1240, 1180), fill=CLAY)
roots(d, 1240, 1180, (200, 120, 86, 255), seed=4, n=9, width=7)
d.text((90, 760), 'LIVE IN', font=font(SANS_B, 130), fill=OAT)
d.text((90, 900), 'SHILLONG', font=font(SANS_B, 190), fill=OAT)
d.text((90, 1260), 'Your event, your date, your venue', font=font(SERIF_I, 64), fill=INK)
d.text((90, 1360), 'A3 · A2 · A1 posters, printed in Shillong', font=font(SANS, 44), fill=PLUM2)
paste_center(im, logo(False, 330), 1020, 1620)
save(im, 'poster.png')

# --- roll-up banner ---
im = Image.new('RGBA', (850, 2000))
g = ImageDraw.Draw(im)
for y in range(2000):
    t = y / 2000
    c = tuple(int(PLUM[k] + (UMBER[k] - PLUM[k]) * t) for k in range(3))
    g.line((0, y, 850, y), fill=c + (255,))
roots(g, 850, 2000, (255, 255, 255, 36), seed=7, n=6, width=6)
paste_center(im, logo(True, 640), 425, 380)
for i, t in enumerate(['Events', 'Photo / Video', 'Live Streaming', 'Social Media', 'Design', 'Print']):
    g.text((425, 820 + i * 120), t, font=font(SANS_B, 72), fill=OAT, anchor='mm')
g.rectangle((0, 1780, 850, 2000), fill=CLAY)
g.text((425, 1890), '@therootsshillong', font=font(SANS_B, 56), fill=OAT, anchor='mm')
save(im, 'rollup.png')

# --- paper bag (kraft) ---
im, d = flat('bag', 1000, 1200, KRAFT)
r = random.Random(1)
for _ in range(9000):
    x, y = r.randrange(1000), r.randrange(1200)
    v = r.randint(-14, 14)
    d.point((x, y), fill=(KRAFT[0] + v, KRAFT[1] + v, KRAFT[2] + v, 255))
paste_center(im, logo(False, 620), 500, 560)
save(im, 'bag.png')

# --- mailer box ---
im, d = flat('box', 1200, 1200, PLUM)
small = logo(True, 150)
for row in range(8):
    for col in range(6):
        x = col * 200 + (100 if row % 2 else 0) - 25
        y = row * 150 + 20
        s = small.copy()
        s.putalpha(s.getchannel('A').point(lambda a: int(a * 0.22)))
        im.alpha_composite(s, (x, y))
paste_center(im, logo(True, 640), 600, 600)
save(im, 'box.png')

# --- product label (jar wrap) ---
im, d = flat('label', 2000, 700, OAT)
d.rectangle((0, 0, 2000, 70), fill=CLAY)
d.rectangle((0, 630, 2000, 700), fill=CLAY)
for cx in (500, 1500):
    d.text((cx, 270), 'YOUR BRAND', font=font(SERIF_B, 120), fill=PLUM, anchor='mm')
    d.text((cx, 400), 'Small batch · Made in Meghalaya', font=font(SERIF_I, 56), fill=INK, anchor='mm')
    d.text((cx, 500), 'Label sample', font=font(SANS, 40), fill=CLAY, anchor='mm')
save(im, 'label.png')

# --- hang tag ---
im, d = flat('tag', 500, 900, OAT)
d.rectangle((0, 700, 500, 900), fill=PLUM)
paste_center(im, logo(False, 360), 250, 420)
d.ellipse((215, 70, 285, 140), fill=(120, 110, 115))
d.text((250, 800), 'Handmade in Shillong', font=font(SERIF_I, 34), fill=OAT, anchor='mm')
save(im, 'tag.png')

# --- thank-you card ---
im, d = flat('thanks', 1050, 700, OAT)
roots(d, 1050, 700, (226, 214, 203, 255), seed=13, n=7, width=4)
d.text((525, 290), 'Thank you', font=font(SERIF_I, 150), fill=PLUM, anchor='mm')
d.text((525, 430), 'for choosing us', font=font(SANS, 44), fill=CLAY, anchor='mm')
paste_center(im, logo(False, 260), 525, 580)
save(im, 'thanks.png')

# --- pin badge ---
im = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.ellipse((0, 0, 1023, 1023), fill=CLAY + (255,))
d.ellipse((90, 90, 933, 933), fill=OAT + (255,))
paste_center(im, logo(False, 600), 512, 520)
im.save(os.path.join(OUT, 'badge.png'))

print('art written to', OUT, sorted(os.listdir(OUT)))
