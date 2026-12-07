"""
Prepara los recursos del refinamiento visual a partir de tools/sources/ramo_mejoras
(texturas y capas de luz del paquete «ramo_mejoras.zip»):

- Texturas de papel (marfil, rubor y crema): reducidas y comprimidas, para la
  carta y el sobre; y un «grano» neutro (derivado de la crema) que se aplica en
  multiplicar sobre cualquier color de envoltorio.
- Capas de luz con transparencia real: resplandor cálido, sombra de contacto y
  bokeh suave, recortadas a su contenido y reducidas (se usaban a 1024 px con
  mucho espacio vacío).
- Pétalos desenfocados (versiones «-soft») para la capa cercana del fondo, sin
  usar filter: blur en vivo.

Las miniaturas «reference_*» del paquete son de 94 × 127 px con fondo incluido:
solo se usaron como referencia de estilo, no como recursos.

Uso:  python -I tools/bake_refinement.py   (reescribe solo sus propias salidas)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools' / 'sources' / 'ramo_mejoras'
TEX = ROOT / 'public' / 'assets' / 'textures'
FX = ROOT / 'public' / 'assets' / 'effects'
PART = ROOT / 'public' / 'assets' / 'particles'


def save(im: Image.Image, path: Path, q=82, lossless=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, 'WEBP', quality=q, method=6, lossless=lossless)
    print(f'{path.relative_to(ROOT)}  {im.size[0]}×{im.size[1]}  {path.stat().st_size // 1024} KB')


def textures():
    for name, size in (('ivory', 768), ('blush', 512), ('cream', 512)):
        im = Image.open(SRC / f'{name}.webp').convert('RGB').resize((size, size), Image.LANCZOS)
        # el original tiene muy poco contraste (≈1 %): se realza el grano 1,8× para
        # que se perciba como papel, y se comprime a calidad 92 (a 80 se borraba)
        a = np.asarray(im, np.float32)
        a = a.mean(axis=(0, 1)) + (a - a.mean(axis=(0, 1))) * 1.8
        save(Image.fromarray(a.clip(0, 255).astype(np.uint8)), TEX / f'paper-{name}.webp', q=92)
    # grano neutro: luminancia centrada cerca del blanco con más contraste,
    # para multiplicar sobre el color del envoltorio sin teñirlo
    a = np.asarray(Image.open(SRC / 'cream.webp').convert('L').resize((768, 768), Image.LANCZOS), np.float32)
    g = 246 + (a - a.mean()) * 2.6
    save(Image.fromarray(g.clip(205, 255).astype(np.uint8), 'L').convert('RGB'), TEX / 'paper-grain.webp', q=80)


def crop_alpha(im: Image.Image, pad=8):
    a = np.asarray(im.getchannel('A'))
    ys, xs = np.where(a > 2)
    l, t, r, b = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, b + pad)))


def overlays():
    for name, out, width in (('warm_glow', 'warm-glow.webp', 512), ('contact_shadow', 'contact-shadow.webp', 512), ('soft_bokeh', 'soft-bokeh.webp', 128)):
        im = crop_alpha(Image.open(SRC / f'{name}.png').convert('RGBA'))
        h = round(im.height * width / im.width)
        save(im.resize((width, h), Image.LANCZOS), FX / out, q=88)


def soft_petals():
    for i in range(1, 10):
        src = PART / f'petals-{i}.webp'
        im = Image.open(src).convert('RGBA')
        pad = 6
        big = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
        big.paste(im, (pad, pad))
        # desenfoque con alfa premultiplicado (sin halos oscuros)
        arr = np.asarray(big, np.float32) / 255
        rgb, al = arr[..., :3] * arr[..., 3:4], arr[..., 3:4]
        pre = Image.fromarray((np.concatenate([rgb, al], -1) * 255).astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(2.2))
        p = np.asarray(pre, np.float32) / 255
        a = p[..., 3:4]
        rgb = np.where(a > 0.001, p[..., :3] / np.maximum(a, 0.001), 0)
        out = Image.fromarray((np.concatenate([rgb, a], -1) * 255).clip(0, 255).astype(np.uint8), 'RGBA')
        save(out, PART / f'petals-{i}-soft.webp', q=85)


if __name__ == '__main__':
    textures()
    overlays()
    soft_petals()
