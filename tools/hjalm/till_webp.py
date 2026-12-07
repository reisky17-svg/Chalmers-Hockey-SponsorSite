"""Beskär bildrutorna i out/ och sparar dem som WebP i assets/kit/hjalm/."""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.join(HERE, '..', '..', 'assets', 'kit', 'hjalm')
CROP = (164, 150, 1136, 1167)   # samma utsnitt som CROP i kit-zones.js (x0, y0, x1, y1)
W = 680
H = round(W * (CROP[3] - CROP[1]) / (CROP[2] - CROP[0]))

os.makedirs(DEST, exist_ok=True)
for a in range(0, 111, 5):
    im = Image.open(os.path.join(HERE, 'out', '%03d.png' % a)).crop(CROP).resize((W, H), Image.LANCZOS)
    im.save(os.path.join(DEST, '%03d.webp' % a), quality=70, method=6, alpha_quality=70)
