"""Centra cada foto de producto en un lienzo 4:3 con el mismo margen por los cuatro lados.
Así el producto queda en el centro exacto en las tarjetas, la ficha y el inicio, en celular y en computadora.
Uso: python3 scripts/center_images.py   (se puede correr varias veces: el resultado es el mismo)"""
import glob, os
from PIL import Image, ImageChops

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'assets')
SCENE = {'vento-dakar', 'vento-nitrox', 'forza-scrambler', 'forza-evo', 'spike-disco', 'vento-gts', 'vento-thunderstar', 'vento-cyclone', 'forza-sf501', 'forza-batllos', 'forza-nova', 'spike-banda', 'vento-reptile', 'forza-savage', 'cummins', 'gd-50', 'gd-100', 'gd-30m', 'gd-25m', 'gd-30t', 'gd-33t', 'gd-75', 'gd-1000', 'construy-galon-caucho', 'construy-galon-esmalte', 'grandlion', 'terralord', 'moto-aventura', 'suv-blanca', 'cummins', 'panel550', 'gac', 'toyota-4runner',
         'corolla-par', 'corolla-cross-plata', 'sentra-blanco', 'sentra-gris', 'toyota-corolla'}
MARGIN = 0.08  # margen mínimo alrededor del producto


def bbox(im):
    if im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] < 250:
        return im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    rgb = im.convert('RGB')
    return ImageChops.difference(rgb, Image.new('RGB', rgb.size, (255, 255, 255))).convert('L').point(lambda v: 255 if v > 22 else 0).getbbox()


def center(path):
    key = os.path.basename(path)[:-5]
    if key in SCENE:
        return
    im = Image.open(path)
    transparent = im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] < 250
    im = im.convert('RGBA' if transparent else 'RGB')
    bb = bbox(im)
    if not bb:
        return
    obj = im.crop(bb)
    w, h = obj.size
    # lienzo 4:3 que deja el margen en el lado más justo
    cw = max(w / (1 - 2 * MARGIN), h / (1 - 2 * MARGIN) * 4 / 3)
    ch = cw * 3 / 4
    cw, ch = round(cw), round(ch)
    canvas = Image.new(im.mode, (cw, ch), (255, 255, 255, 0) if transparent else (255, 255, 255))
    canvas.paste(obj, ((cw - w) // 2, (ch - h) // 2), obj if transparent else None)
    s = min(1, 1400 / cw)
    if s < 1:
        canvas = canvas.resize((round(cw * s), round(ch * s)), Image.LANCZOS)
    canvas.save(path, 'WEBP', quality=86, method=6)


for d in ('products', 'fotos'):
    for f in glob.glob(os.path.join(ROOT, d, '*.webp')):
        center(f)
print('listo')
