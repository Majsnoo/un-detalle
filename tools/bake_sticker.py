"""
Hornea en las fotos de flores el estilo «sticker» que antes se dibujaba en vivo
con 4 filtros CSS drop-shadow por flor (contorno blanco, brillo rosado y sombra).
Esos filtros se recalculaban en cada cuadro mientras las flores se movían y, en
el iPhone, poner y quitar flores rápido agotaba la memoria y Safari recargaba la
página. Horneado, el navegador solo dibuja imágenes.

Uso:  python -I tools/bake_sticker.py
- Lee y reescribe public/assets/flowers/*.webp y public/assets/asset-report.json.
- Es idempotente: marca cada flor con "pad" en el reporte y no la vuelve a hornear.
- Añade un margen transparente (PAD) y recalcula anchorX, anchorY y headWidth para
  que la flor quede exactamente en el mismo sitio y con el mismo tamaño.
- No reescala la foto: el contorno se dibuja a su resolución real.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'public' / 'assets'
REPORT = ASSETS / 'asset-report.json'
PAD = 20  # px a cada lado: cabe el brillo y la sombra


def layer(alpha: Image.Image, rgb: tuple[int, int, int], k: float) -> Image.Image:
    a = (np.asarray(alpha, dtype=np.float32) * k).clip(0, 255).astype(np.uint8)
    out = Image.new('RGBA', alpha.size, rgb + (0,))
    out.putalpha(Image.fromarray(a, 'L'))
    return out


def bake(im: Image.Image) -> Image.Image:
    im = im.convert('RGBA')
    w, h = im.size
    W, H = w + 2 * PAD, h + 2 * PAD
    base = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    base.paste(im, (PAD, PAD), im)
    a = base.getchannel('A')
    grown = a.filter(ImageFilter.MaxFilter(5))  # 2 px alrededor de la silueta
    outline = grown.filter(ImageFilter.GaussianBlur(0.6))
    glow = grown.filter(ImageFilter.GaussianBlur(7))
    shadow = ImageChops.offset(a, 0, 6).filter(ImageFilter.GaussianBlur(5))
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out = Image.alpha_composite(out, layer(shadow, (90, 35, 52), 0.22))
    out = Image.alpha_composite(out, layer(glow, (255, 235, 242), 0.75))
    out = Image.alpha_composite(out, layer(outline, (255, 255, 255), 1.0))
    return Image.alpha_composite(out, base)


def main():
    report = json.loads(REPORT.read_text(encoding='utf-8'))
    done = 0
    for key, info in report.items():
        if not key.startswith('flowers/') or 'pad' in info:
            continue
        path = ASSETS / info['path'].removeprefix('assets/')
        src = Image.open(path)
        w, h = src.size
        out = bake(src)
        W, H = out.size
        out.save(path, 'WEBP', quality=94, method=6)
        ax, ay, hw = info.get('anchorX', 0.5), info.get('anchorY', 0.45), info.get('headWidth', 0.8)
        info.update(
            width=W,
            height=H,
            anchorX=round((ax * w + PAD) / W, 4),
            anchorY=round((ay * h + PAD) / H, 4),
            headWidth=round(hw * w / W, 4),
            pad=PAD,
        )
        done += 1
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'horneadas: {done}')


if __name__ == '__main__':
    main()
