"""
Limpia y optimiza los recursos de recursos_ramo.zip para la web.

Uso:  python -I tools/process_assets.py <carpeta_extraida> <public/assets>

Por cada PNG:
  1. Quita la neblina rosa del fondo de la lámina (alfa <= 34) y reescala el alfa.
  2. Borra las líneas de marco: filas/columnas casi completas a <= 8 px del borde.
  3. Etiqueta componentes conectados y descarta fragmentos de elementos vecinos
     (piezas que tocan el borde y son pequeñas frente a la pieza principal).
  4. Recorta al contenido y guarda WebP con alfa (sin reescalar: no se inventa detalle).
Las hojas de partículas (pétalos, corazones, destellos) se separan en piezas.
Escribe un informe JSON con dimensiones reales para el manifiesto.
"""
import json
import os
import sys
from collections import deque

import numpy as np
from PIL import Image

SRC, DST = sys.argv[1], sys.argv[2]
HAZE = 34


def label(mask):
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32)
    comps = []
    n = 0
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not lab[y, x]:
                n += 1
                q = deque([(y, x)])
                lab[y, x] = n
                pts = []
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                                lab[ny, nx] = n
                                q.append((ny, nx))
                ys = [p[0] for p in pts]
                xs = [p[1] for p in pts]
                comps.append({'id': n, 'area': len(pts), 'y0': min(ys), 'y1': max(ys), 'x0': min(xs), 'x1': max(xs)})
    return lab, comps


def dehaze(a):
    al = a[..., 3].astype(np.float32)
    al = np.clip((al - HAZE) / (255 - HAZE), 0, 1) * 255
    a[..., 3] = al.astype(np.uint8)
    return a


def strip_frames(a, band=8):
    al = a[..., 3]
    h, w = al.shape
    for y in list(range(min(band, h))) + list(range(max(0, h - band), h)):
        if (al[y] > 0).mean() > 0.45:
            al[y] = 0
    for x in list(range(min(band, w))) + list(range(max(0, w - band), w)):
        if (al[:, x] > 0).mean() > 0.45:
            al[:, x] = 0
    return a


def drop_fragments(a, edge=10, keep_ratio=0.3, min_ratio=0.004):
    al = a[..., 3]
    h, w = al.shape
    lab, comps = label(al > 0)
    if not comps:
        return a
    big = max(c['area'] for c in comps)
    for c in comps:
        touches = c['x0'] < edge or c['y0'] < edge or c['x1'] >= w - edge or c['y1'] >= h - edge
        tiny = c['area'] < big * min_ratio
        if tiny or (touches and c['area'] < big * keep_ratio):
            al[lab == c['id']] = 0
    return a


def keep_largest(a):
    al = a[..., 3]
    lab, comps = label(al > 0)
    if comps:
        big = max(comps, key=lambda c: c['area'])
        al[lab != big['id']] = 0
    return a


def head_metrics(a):
    """Centro y ancho de la flor (píxeles opacos que no son verdes: sin tallo ni hojas)."""
    rgb = a[..., :3].astype(np.int32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    green = (g > r + 8) & (g > b)
    m = (a[..., 3] > 160) & ~green
    ys, xs = np.nonzero(m)
    h, w = a.shape[:2]
    if len(xs) < 20:
        return {'anchorX': 0.5, 'anchorY': 0.4, 'headWidth': 0.8}
    x0, x1 = np.percentile(xs, [3, 97])
    return {
        'anchorX': round(float(xs.mean()) / w, 3),
        'anchorY': round(float(ys.mean()) / h, 3),
        'headWidth': round(float(x1 - x0) / w, 3),
    }


def crop(a, pad=2):
    al = a[..., 3]
    ys, xs = np.nonzero(al)
    if len(ys) == 0:
        return a
    y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + pad + 1)
    x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + pad + 1)
    return a[y0:y1, x0:x1]


def save(a, rel):
    out = os.path.join(DST, rel)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    Image.fromarray(a, 'RGBA').save(out, 'WEBP', quality=94, method=6)
    return {'path': 'assets/' + rel.replace(os.sep, '/'), 'width': int(a.shape[1]), 'height': int(a.shape[0])}


report = {}
for cat in ['flowers', 'foliage', 'wrapping', 'ribbons', 'decorations', 'bouquets']:
    for fn in sorted(os.listdir(os.path.join(SRC, cat))):
        if not fn.endswith('.png'):
            continue
        a = np.array(Image.open(os.path.join(SRC, cat, fn)).convert('RGBA'))
        a = dehaze(a)
        a = strip_frames(a)
        if cat in ('wrapping', 'ribbons'):
            a = keep_largest(a)
        else:
            a = drop_fragments(a, keep_ratio=0.12 if fn.startswith(('babys', 'lavender', 'greenery', 'daisy')) else 0.3)
        a = crop(a)
        meta = head_metrics(a) if cat == 'flowers' else {}
        report[f'{cat}/{fn[:-4]}'] = {**save(a, os.path.join(cat, fn[:-4] + '.webp')), **meta}
        continue
        a = crop(a)
        report[f'{cat}/{fn[:-4]}'] = save(a, os.path.join(cat, fn[:-4] + '.webp'))

# Partículas: separar cada pieza de la hoja
for fn, min_area in [('petals', 40), ('hearts', 40), ('sparkles', 25)]:
    a = np.array(Image.open(os.path.join(SRC, 'particles', fn + '.png')).convert('RGBA'))
    a = dehaze(a)
    a = strip_frames(a)
    lab, comps = label(a[..., 3] > 0)
    k = 0
    for c in sorted(comps, key=lambda c: -c['area']):
        if c['area'] < min_area:
            continue
        piece = np.zeros_like(a)
        m = lab == c['id']
        piece[m] = a[m]
        piece = crop(piece)
        k += 1
        report[f'particles/{fn}-{k}'] = save(piece, os.path.join('particles', f'{fn}-{k}.webp'))

for fn in sorted(os.listdir(os.path.join(SRC, 'backgrounds'))):
    im = Image.open(os.path.join(SRC, 'backgrounds', fn)).convert('RGB')
    out = os.path.join(DST, 'backgrounds', fn.rsplit('.', 1)[0] + '.webp')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out, 'WEBP', quality=90)
    report['backgrounds/' + fn.rsplit('.', 1)[0]] = {'path': 'assets/backgrounds/' + os.path.basename(out), 'width': im.width, 'height': im.height}

with open(os.path.join(DST, 'asset-report.json'), 'w', encoding='utf-8') as f:
    json.dump(report, f, indent=1)
print(len(report), 'recursos procesados')
