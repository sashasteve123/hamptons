#!/usr/bin/env python3
"""Show baked people with their labels side by side (development only).
Usage: python3 tools/view-masks.py hamptons out.png Name [Name...]"""
import sys, os
import numpy as np
from PIL import Image
world, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'worlds', world, 'art', 'people')
C = {0: (40, 40, 48), 1: (240, 170, 170), 2: (240, 210, 60), 3: (80, 120, 230), 4: (70, 190, 110), 5: (230, 40, 40)}
def colour(mk):
    c = np.zeros(mk.shape + (3,), np.uint8)
    for k, v in C.items(): c[mk == k] = v
    return Image.fromarray(c)
tiles = []
for n in names:
    for kind, s in (('face', .45), ('walk', .62)):
        p = os.path.join(D, f'{n}-{kind}.webp')
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGBA'); mk = np.array(Image.open(os.path.join(D, f'{n}-{kind}-mask.png'))) // 40
        bg = Image.new('RGB', im.size, (70, 80, 70)); bg.paste(im, (0, 0), im)
        W, H = int(im.size[0] * s), int(im.size[1] * s)
        t = Image.new('RGB', (W * 2 + 6, H), (20, 20, 20)); t.paste(bg.resize((W, H)), (0, 0)); t.paste(colour(mk).resize((W, H)), (W + 6, 0)); tiles.append(t)
W = max(t.size[0] for t in tiles); H = sum(t.size[1] for t in tiles) + 4 * len(tiles)
o = Image.new('RGB', (W, H), (20, 20, 20)); y = 0
for t in tiles: o.paste(t, (0, y)); y += t.size[1] + 4
o.save(out); print(o.size)
