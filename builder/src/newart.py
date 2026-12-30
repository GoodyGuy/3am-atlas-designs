# Stand-in pictures for a city that Mady adds later in the content editor: a suitcase in the style of each design that
# has a picture per city, and a plain street plan for the map covers of option 4.   python src/newart.py
import os, sys, random
from PIL import Image, ImageDraw, ImageEnhance, ImageOps
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\', '/') + '/'; sys.path.insert(0, D + '3d')
from knit import knit
case = Image.open(D + '3d/toys/xcase.webp').convert('RGBA'); case = case.crop(case.getbbox())
def on(bg, w, h, size):
    s = Image.new('RGB', (w, h), bg); c = case.copy(); c.thumbnail((int(w * size), int(h * size)), Image.LANCZOS); s.paste(c, ((w - c.width) // 2, (h - c.height) // 2), c); return s
def out(n, f): os.makedirs(D + f'themes/{n}/files', exist_ok=True); return D + f'themes/{n}/files/{f}'
knit(on('#2F6F8F', 34, 44, .86), out(13, 'knit-new.webp'))
ImageEnhance.Contrast(on('#7A4BC2', 88, 62, .9)).enhance(1.12).quantize(28, dither=Image.Dither.NONE).save(out(8, 'px-new.png'))
g = ImageOps.autocontrast(on('#101010', 54, 38, .92).convert('L'), cutoff=1).load(); c = 13; o = Image.new('RGB', (54 * c, 38 * c), '#2036F5'); d = ImageDraw.Draw(o)      # the same dots as half() in themes/10/theme.py
for y in range(38):
    for x in range(54):
        r = (g[x, y] / 255) ** 1.1 * c * .66
        if r > .9: X = x * c + c / 2 + (c / 2 if y % 2 else 0); Y = y * c + c / 2; d.ellipse((X - r, Y - r, X + r, Y + r), fill='#FFFFFF')
o.quantize(12).save(out(10, 'dots-new.png'), optimize=True)
r = random.Random(3); m = Image.new('RGB', (900, 780), '#F8F8F2'); d = ImageDraw.Draw(m); d.polygon([(560, 90), (760, 60), (790, 250), (600, 280)], fill='#D5E8C6'); d.polygon([(0, 620), (300, 560), (620, 640), (900, 600), (900, 780), (0, 780)], fill='#A9D7E6')
for i in range(-6, 16):
    x = i * 70 + r.randint(-14, 14); d.line([(x, 0), (x + 190, 600 + r.randint(-20, 10))], fill='#B9BDB4', width=5)
    y = i * 62 + r.randint(-12, 12)
    if y < 540: d.line([(0, y + 60), (900, y - 40)], fill='#B9BDB4', width=5)
d.line([(0, 420), (380, 300), (900, 330)], fill='#D9A21B', width=15); d.line([(380, 300), (470, 620)], fill='#D9A21B', width=15); m.resize((300, 260), Image.LANCZOS).save(out(4, 'mini-new.webp'), quality=84)
