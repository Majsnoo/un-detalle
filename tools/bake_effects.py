"""
Hornea en imágenes los efectos que antes calculaba el navegador en vivo, para
que la tarjeta gráfica no los repita en cada cuadro:

- Fondo: el jardín y el bokeh desenfocados (antes `filter: blur(26px)` y
  `blur(6px)` sobre capas de pantalla completa) y combinados en una sola imagen
  (antes el bokeh se mezclaba en vivo en modo «pantalla»), ampliados con
  suavidad para que no se noten píxeles al estirarse.
- Halo: los rayos de luz detrás del ramo (antes un repeating-conic-gradient con
  máscara radial); ahora es una imagen con transparencia que solo gira.

Uso:  python -I tools/bake_effects.py   (crea archivos nuevos; no toca los originales)
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
BG = ROOT / 'public' / 'assets' / 'backgrounds'
FX = ROOT / 'public' / 'assets' / 'effects'


def soft_background(name: str, blur_px: float, saturate: float, bright: float, out: str):
    im = Image.open(BG / f'{name}.webp').convert('RGB')
    w, h = im.size
    # margen reflejado: el desenfoque no oscurece las orillas
    pad = int(blur_px * 3) + 2
    big = Image.new('RGB', (w + 2 * pad, h + 2 * pad))
    arr = np.pad(np.asarray(im), ((pad, pad), (pad, pad), (0, 0)), mode='reflect')
    big = Image.fromarray(arr)
    big = big.filter(ImageFilter.GaussianBlur(blur_px)).crop((pad, pad, pad + w, pad + h))
    if saturate != 1:
        big = ImageEnhance.Color(big).enhance(saturate)
    if bright != 1:
        big = ImageEnhance.Brightness(big).enhance(bright)
    # ampliar con suavidad y un último desenfoque ligero (sin escalones al estirar)
    up = big.resize((w * 4, h * 4), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    up.save(BG / out, 'WEBP', quality=88, method=6)
    print(out, up.size)


def halo_rays(size=640, rays=16, out='halo-rays.webp'):
    """Rayos como el repeating-conic-gradient anterior (22,5° de periodo, haz de
    ~7° con el centro en 11,5°) y la máscara radial (opaco hasta 16 %, 55 % a
    36 %, transparente a 66 % de la distancia a la esquina)."""
    c = (size - 1) / 2
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    dx, dy = x - c, y - c
    ang = (np.degrees(np.arctan2(dx, -dy)) + 360) % 22.5  # como conic-gradient: 0° arriba, sentido horario
    beam = np.clip(1 - np.abs(ang - 11.5) / 3.5, 0, 1)  # triángulo 8°→11,5°→15°
    corner = math.hypot(c, c)
    r = np.hypot(dx, dy) / corner
    mask = np.interp(r, [0, 0.16, 0.36, 0.66, 1], [1, 1, 0.55, 0, 0])
    a = (beam * 0.48 * mask * 255).clip(0, 255).astype(np.uint8)
    rgba = np.zeros((size, size, 4), np.uint8)
    rgba[..., 0], rgba[..., 1], rgba[..., 2], rgba[..., 3] = 255, 250, 240, a
    FX.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, 'RGBA').filter(ImageFilter.GaussianBlur(1.2)).save(FX / out, 'WEBP', quality=90, method=6)
    print(out, size)


def merge_screen(base: str, top: str, alpha: float, out: str):
    """Jardín + bokeh en una sola imagen (antes: mezcla «pantalla» en vivo,
    que obligaba a recomponer todo el fondo en cada cuadro)."""
    a = Image.open(BG / base).convert('RGB')
    b = Image.open(BG / top).convert('RGB')
    # «cover» centrado del bokeh sobre el tamaño del jardín
    s = max(a.width / b.width, a.height / b.height)
    b = b.resize((round(b.width * s), round(b.height * s)), Image.BICUBIC)
    l, t = (b.width - a.width) // 2, (b.height - a.height) // 2
    b = b.crop((l, t, l + a.width, t + a.height))
    A = np.asarray(a, np.float32) / 255
    B = np.asarray(b, np.float32) / 255
    screen = 1 - (1 - A) * (1 - B)
    mix = A + (screen - A) * alpha
    Image.fromarray((mix * 255).clip(0, 255).astype(np.uint8)).save(BG / out, 'WEBP', quality=88, method=6)
    print(out, a.size)


if __name__ == '__main__':
    soft_background('garden', 4.5, 0.85, 1.08, 'garden-soft.webp')
    soft_background('bokeh', 1.2, 1, 1, 'bokeh-soft.webp')
    merge_screen('garden-soft.webp', 'bokeh-soft.webp', 0.45, 'garden-bokeh.webp')
    # halo_rays(): ya no se usa (refinamiento 2026-12-07: luz cálida difusa en vez de rayos)
