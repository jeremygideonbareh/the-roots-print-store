"""Blender renders (tools/renders/*.png) -> web images (public/img/products/*.webp), trimmed to content."""
import glob
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'img', 'products')
os.makedirs(OUT, exist_ok=True)
for f in glob.glob(os.path.join(ROOT, 'tools', 'renders', '*.png')):
    name = os.path.basename(f)[:-4]
    im = Image.open(f).convert('RGBA')
    if name.startswith('hero_'):
        # floating objects: crop tight to the object so CSS sizing is predictable
        bbox = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
        if bbox:
            im = im.crop(bbox)
        im.thumbnail((700, 700), Image.LANCZOS)
    else:
        im = im.resize((800, 800), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=82, method=4)
    print(name, im.size)
