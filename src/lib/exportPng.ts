import { computeLayout } from '../model/layout';
import { CANVAS, type Composition } from '../model/types';

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
    img.src = src;
  });

/**
 * Dibuja el ramo en un lienzo usando el mismo cálculo de composición que la
 * página y devuelve un PNG. scale=1 → 1000 × 1100 px.
 */
export async function renderBouquetPng(comp: Composition, scale = 1, background = true): Promise<Blob> {
  const { items } = computeLayout(comp);
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS.w * scale;
  canvas.height = CANVAS.h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';

  if (background) {
    const g = ctx.createRadialGradient(500, 520, 60, 500, 600, 900);
    g.addColorStop(0, '#fffaf6');
    g.addColorStop(0.6, '#f7e6e4');
    g.addColorStop(1, '#ecd0d3');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CANVAS.w, CANVAS.h);
  }

  const imgs = new Map<string, HTMLImageElement>();
  await Promise.all([...new Set(items.map((i) => i.src))].map(async (s) => imgs.set(s, await loadImage(s))));

  for (const p of items) {
    const img = imgs.get(p.src)!;
    ctx.save();
    const ox = p.x + p.w * p.originX;
    const oy = p.y + p.h * p.originY;
    ctx.translate(ox, oy);
    ctx.rotate((p.rot * Math.PI) / 180);
    ctx.translate(-p.w * p.originX, -p.h * p.originY);
    if (p.kind === 'flower') {
      // Contorno blanco tipo sticker + sombra suave, como en pantalla
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 5;
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) ctx.drawImage(img, dx, dy, p.w, p.h);
      ctx.shadowColor = 'rgba(110, 40, 60, 0.25)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 6;
    } else if (p.kind === 'wrap-front') {
      ctx.shadowColor = 'rgba(110, 40, 60, 0.2)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = -6;
    }
    ctx.drawImage(img, 0, 0, p.w, p.h);
    ctx.restore();
  }

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear el PNG'))), 'image/png'));
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
