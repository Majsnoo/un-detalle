"""
Hornea en las fotos de flores el estilo «sticker» que antes se dibujaba en vivo
con 4 filtros CSS drop-shadow por flor (contorno, brillo y sombras).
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
    # Refinamiento 2026-12-07: menos «sticker» y más profundidad. El contorno es
    # de 1 px, cálido y semitransparente (antes 2 px blanco puro); el brillo es
    # champán y más tenue; y hay dos sombras: una de contacto, corta y oscura,
    # y otra amplia y suave, para que cada flor se asiente sobre las de atrás.
    rim = a.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    glow = a.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(6))
    contact = ImageChops.offset(a, 0, 2).filter(ImageFilter.GaussianBlur(2))
    shadow = ImageChops.offset(a, 1, 7).filter(ImageFilter.GaussianBlur(6))
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out = Image.alpha_composite(out, layer(shadow, (64, 24, 36), 0.3))
    out = Image.alpha_composite(out, layer(contact, (64, 24, 36), 0.18))
    out = Image.alpha_composite(out, layer(glow, (255, 232, 214), 0.2))
    out = Image.alpha_composite(out, layer(rim, (255, 249, 242), 0.82))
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
