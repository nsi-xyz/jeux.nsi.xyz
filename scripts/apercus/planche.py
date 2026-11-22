"""Planche-contact : 6 images par jeu, une ligne par jeu. usage: planche.py <dossier frames> <sortie.png> slug1 slug2 ..."""
import sys, os
from PIL import Image, ImageDraw
base, out, slugs = sys.argv[1], sys.argv[2], sys.argv[3:]
idx = [10, 90, 170, 260, 350, 440]
W, H = 320, 180
sheet = Image.new('RGB', (W * len(idx), (H + 14) * len(slugs)), 'white')
d = ImageDraw.Draw(sheet)
for r, s in enumerate(slugs):
    d.text((4, r * (H + 14) + 1), s, fill='black')
    for c, k in enumerate(idx):
        f = os.path.join(base, s, '%04d.jpg' % k)
        if os.path.exists(f):
            sheet.paste(Image.open(f).resize((W, H)), (c * W, r * (H + 14) + 14))
sheet.save(out)
