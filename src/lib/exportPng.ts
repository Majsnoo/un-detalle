import { computeLayout } from '../model/layout';
import { GRAIN_HREF, svgUri } from './wrapArt';
import { CANVAS, type Composition } from '../model/types';

/** Archivo de la página como data URL (para incrustarlo en un SVG) */
async function toDataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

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

  // Un SVG convertido en imagen no carga archivos externos: se incrusta la textura
  const grain = await toDataUrl(GRAIN_HREF).catch(() => '');
  const inline = (svg: string) => (grain ? svg.split(`href="${GRAIN_HREF}"`).join(`href="${grain}"`) : svg);
  const imgs = new Map<string, HTMLImageElement>();
  const srcOf = (i: (typeof items)[number]) => (i.svg ? svgUri(inline(i.svg)) : i.src);
  await Promise.all([...new Set(items.map(srcOf))].map(async (s) => imgs.set(s, await loadImage(s))));

  for (const p of items) {
    const img = imgs.get(srcOf(p))!;
    ctx.save();
    const ox = p.x + p.w * p.originX;
    const oy = p.y + p.h * p.originY;
    ctx.translate(ox, oy);
    ctx.rotate((p.rot * Math.PI) / 180);
    ctx.translate(-p.w * p.originX, -p.h * p.originY);
    // Las flores ya traen horneados el contorno, el brillo y las sombras; aquí solo
    // se replica el ajuste de color por profundidad de la página (si el navegador lo soporta)
    if (p.tone !== undefined) ctx.filter = `brightness(${(0.97 + 0.06 * p.tone).toFixed(3)}) saturate(${(1 + 0.06 * p.tone).toFixed(3)})`;
    if (p.kind === 'wrap-front') {
      ctx.shadowColor = 'rgba(110, 40, 60, 0.2)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = -6;
    }
    ctx.drawImage(img, 0, 0, p.w, p.h);
    ctx.filter = 'none';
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
