import { asset, DECOS, RIBBONS, SPECIES_BY_ID, WRAPS, variantOf, type DecoId } from '../data/catalog';
import type { AssetKey } from '../data/assets.generated';
import { NECK_Y, svgUri, tagSvg, wrapBackSvg, wrapFrontSvg } from '../lib/wrapArt';
import { CANVAS, type Composition } from './types';

export interface Placed {
  key: string;
  kind: 'flower' | 'foliage' | 'wrap-back' | 'wrap-front' | 'ribbon' | 'deco';
  asset: AssetKey;
  src: string;
  /** Esquina superior izquierda y tamaño en unidades del lienzo */
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  /** Punto de giro (fracciones de la imagen): base del tallo para flores */
  originX: number;
  originY: number;
  z: number;
  uid?: string;
  decoId?: DecoId;
  /** Flor del centro: guarda el mensaje secreto */
  special?: boolean;
  /** Pieza vectorial: se dibuja como SVG en la página (la exportación lo convierte en imagen) */
  svg?: string;
  /** Profundidad de la flor: 0 = atrás (arriba, en penumbra) · 1 = delante (abajo, iluminada) */
  tone?: number;
}

export interface Layout {
  items: Placed[];
  /** Centro y radios de la cúpula floral (para efectos) */
  dome: { cx: number; cy: number; rx: number; ry: number };
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function img(key: AssetKey) {
  const a = asset(key);
  return { src: a.path, ratio: a.height / a.width, a };
}

export function computeLayout(comp: Composition): Layout {
  const items: Placed[] = [];
  const n = Math.max(1, comp.flowers.length);

  // Cúpula que crece con la cantidad de flores
  const R = clamp(92 * Math.sqrt(n), 120, 330);
  const dome = { cx: 500, cy: 500, rx: R * 1.16, ry: R * 0.8 };

  // Tamaño: llenar la cúpula con un solape natural
  const heads = comp.flowers.map((f) => SPECIES_BY_ID.get(f.species)?.head ?? 180);
  const sumArea = heads.reduce((s, h) => s + (Math.PI / 4) * h * h, 0) || 1;
  const fill = clamp(Math.sqrt((Math.PI * dome.rx * dome.ry * 1.55) / sumArea), 0.62, 1.12);

  // Asignación de huecos: las flores protagonistas ocupan el centro
  const order = comp.flowers
    .map((f, i) => ({ f, i, c: SPECIES_BY_ID.get(f.species)?.centrality ?? 0.5 }))
    .sort((a, b) => b.c - a.c || a.i - b.i);

  order.forEach(({ f }, k) => {
    const sp = SPECIES_BY_ID.get(f.species);
    const v = variantOf(f.species, f.color) ?? sp?.variants[0];
    if (!sp || !v) return;
    const r = Math.sqrt((k + 0.5) / n) * (n === 1 ? 0 : 1);
    const th = k * GOLDEN - Math.PI / 2;
    // Copa redondeada arriba y más plana abajo (la base queda dentro del papel)
    const sy = Math.sin(th);
    const side = Math.cos(th) * r;
    const py = sy > 0 ? dome.cy + sy * r * dome.ry * 0.38 - dome.ry * 0.3 * side * side : dome.cy + sy * r * dome.ry;
    // Perspectiva: lo que está más abajo (delante) es un poco mayor
    const depth = 1 + ((py - dome.cy) / dome.ry) * 0.07;
    const { src, ratio, a } = img(v.asset);
    const headFrac = a.headWidth ?? 0.8;
    const w = (sp.head * fill * depth * f.scale) / headFrac;
    const h = w * ratio;
    const ax = a.anchorX ?? 0.5;
    const ay = a.anchorY ?? 0.45;
    // Las flores de la mitad baja no se salen por los lados del cono de papel
    // (se mide con la imagen entera: los pétalos de los lirios caen hacia fuera)
    const padFrac = (a.pad ?? 0) / a.width; // margen horneado (brillo y sombra)
    const halfW = ((Math.max(ax, 1 - ax) - padFrac) * sp.head * fill * depth) / headFrac;
    const reach = py > dome.cy - dome.ry * 0.3 ? Math.max(0, dome.rx * 1.06 - halfW * 1.05) : Infinity;
    const px = dome.cx + clamp(Math.cos(th) * r * dome.rx, -reach, reach);
    const cx = px + f.dx;
    const cy = py + f.dy;
    const tilt = ((px - dome.cx) / dome.rx) * 13;
    items.push({
      key: f.uid,
      uid: f.uid,
      kind: 'flower',
      asset: v.asset,
      src,
      x: cx - w * ax,
      y: cy - h * ay,
      w,
      h,
      rot: tilt + f.rot,
      originX: ax,
      originY: 1,
      z: 300 + Math.round(cy),
      special: k === 0,
      tone: clamp((cy - (dome.cy - dome.ry)) / (dome.ry * 1.6), 0, 1),
    });
  });

  // Follaje opcional («Eucalipto» en Detalles): ramitas que asoman por arriba
  // entre las flores, nunca por los lados.
  if (comp.decos.some((d) => d.id === 'eucalyptus')) {
    const SPRIGS = [
      { a: -122, r: 0.86, w: 210 },
      { a: -90, r: 0.97, w: 235 },
      { a: -58, r: 0.86, w: 210 },
    ];
    SPRIGS.forEach((f, i) => {
      const key: AssetKey = 'foliage/eucalyptus';
      const { src, ratio } = img(key);
      const ang = (f.a * Math.PI) / 180;
      const w = f.w * 0.82 * clamp(dome.rx / 300, 0.75, 1.1);
      const h = w * ratio;
      const fx = dome.cx + Math.cos(ang) * dome.rx * f.r;
      const fy = dome.cy + Math.sin(ang) * dome.ry * f.r;
      items.push({
        key: `foliage-${i}`,
        kind: 'foliage',
        asset: key,
        src,
        x: fx - w / 2,
        y: fy - h * 0.72,
        w,
        h,
        rot: f.a + 90 + (i % 2 ? 6 : -6),
        originX: 0.5,
        originY: 0.95,
        z: 150 + i, // delante del papel trasero, detrás de las flores
      });
    });
  }

  // Envoltorio digital (vector): una capa detrás de las flores y otra delante
  const wrapId = WRAPS.some((x) => x.id === comp.wrap) ? comp.wrap : WRAPS[0].id;
  const full = { x: 0, y: 0, w: CANVAS.w, h: CANVAS.h, rot: 0, originX: 0.5, originY: 1, asset: 'wrapping/pink' as AssetKey };
  items.push({ ...full, key: 'wrap-back', kind: 'wrap-back', src: '', svg: wrapBackSvg(wrapId, dome), z: 100 });
  items.push({ ...full, key: 'wrap-front', kind: 'wrap-front', src: '', svg: wrapFrontSvg(wrapId, dome), z: 2000 });
  const neckY = NECK_Y;

  // Lazo en el cuello del cono
  const rib = RIBBONS.find((x) => x.id === comp.ribbon) ?? RIBBONS[0];
  const ri = img(rib.asset);
  const ribW = 236;
  const ribH = ribW * ri.ratio;
  items.push({ key: 'ribbon', kind: 'ribbon', asset: rib.asset, src: ri.src, x: 500 - ribW / 2, y: neckY - ribH * 0.32, w: ribW, h: ribH, rot: 0, originX: 0.5, originY: 0.3, z: 2100 });

  // Etiqueta rosa colgando del lazo (vector, sin marca)
  items.push({ key: 'tag', kind: 'ribbon', asset: rib.asset, src: svgUri(tagSvg()), x: 505, y: neckY + 10, w: 62, h: 98, rot: -8, originX: 0.5, originY: 0, z: 2150 });

  // Decoraciones
  for (const d of comp.decos) {
    const def = DECOS.find((x) => x.id === d.id);
    if (!def || def.w === 0) continue;
    const di = img(def.asset);
    const w = def.w;
    const h = w * di.ratio;
    // Las piezas del lazo siguen la altura real del cuello
    const yBase = ['gem', 'heart-gold', 'tags'].includes(def.id) ? def.y - 1000 + neckY : def.y;
    items.push({
      key: d.uid,
      uid: d.uid,
      decoId: d.id,
      kind: 'deco',
      asset: def.asset,
      src: di.src,
      x: def.x + d.dx - w / 2,
      y: yBase + d.dy - h / 2,
      w,
      h,
      rot: def.rot,
      originX: 0.5,
      originY: 0.5,
      z: def.front ? 2200 : 200,
    });
  }

  items.sort((a, b) => a.z - b.z);
  return { items, dome };
}

export { CANVAS };
