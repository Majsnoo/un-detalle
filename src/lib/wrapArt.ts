/**
 * Envoltorio vectorial inspirado en los ramos de papel esmerilado: interior del
 * cono, pliego delantero en forma de tulipán con pliegues naturales, grano de
 * papel (textura en multiplicar), luz coherente (principal arriba a la izquierda,
 * sombra hacia el cuello), ribete champán, sombra de contacto del borde sobre
 * las flores y del lazo sobre el papel, y la cola bajo el lazo.
 * Se genera como SVG en el lienzo de 1000 × 1100: en la página va insertado y
 * al exportar el PNG se convierte en imagen (con la textura incrustada).
 */

import { CANVAS } from '../model/types';

export interface WrapPalette {
  light: string;
  mid: string;
  dark: string;
  /** Borde enrollado / de luz */
  edge: string;
  /** Opacidad del papel (esmerilado y translúcidos < 1) */
  alpha: number;
  /** Ribete fino del borde (champán; dorado en el negro) */
  trim: string;
  /** Intensidad del grano de papel (multiplicar) */
  grain: number;
}

export const WRAP_PALETTES: Record<string, WrapPalette> = {
  frosted: { light: '#ffffff', mid: '#f3f5f4', dark: '#d9dfdd', edge: '#ffffff', alpha: 0.9, trim: '#d9bf98', grain: 0.55 },
  pink: { light: '#ffe8ef', mid: '#f9c6d3', dark: '#eaa0b4', edge: '#fff6f8', alpha: 0.95, trim: '#e0b48f', grain: 0.5 },
  white: { light: '#ffffff', mid: '#f7f1f2', dark: '#e2d6d9', edge: '#ffffff', alpha: 1, trim: '#d9bf98', grain: 0.55 },
  cream: { light: '#fff9ee', mid: '#f4e5cb', dark: '#dfc7a0', edge: '#fffaf0', alpha: 1, trim: '#cfa877', grain: 0.6 },
  kraft: { light: '#eed6b4', mid: '#d8b287', dark: '#ba8e5e', edge: '#f7e7cf', alpha: 1, trim: '#f1dcb9', grain: 0.75 },
  transparent: { light: '#ffffff', mid: '#f6f3f5', dark: '#e2dbe0', edge: '#ffffff', alpha: 0.55, trim: '#dcc6a4', grain: 0.3 },
  'pink-transparent': { light: '#fff1f5', mid: '#fbcfdb', dark: '#f0a9bc', edge: '#ffffff', alpha: 0.62, trim: '#e3bb97', grain: 0.3 },
  lavender: { light: '#f5efff', mid: '#ddd0f6', dark: '#bfaae6', edge: '#ffffff', alpha: 0.95, trim: '#d8bf9c', grain: 0.5 },
  black: { light: '#5b5056', mid: '#352d31', dark: '#1d181b', edge: '#e2c17f', alpha: 1, trim: '#e2c17f', grain: 0.35 },
};

export interface WrapGeom {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

/** Altura del cuello (donde va el lazo), en unidades del lienzo */
export const NECK_Y = 790;
/** Largo de la cola de papel bajo el lazo */
const TAIL = 265;
const VIEW = `0 0 ${CANVAS.w} ${CANVAS.h}`;
/** Grano de papel (del paquete de mejoras); relativa para que funcione bajo /un-detalle/ */
export const GRAIN_HREF = 'assets/textures/paper-grain.webp';
const grainImage = (clip: string, k: number) =>
  `<image href="${GRAIN_HREF}" x="0" y="0" width="${CANVAS.w}" height="${CANVAS.h}" preserveAspectRatio="none" clip-path="url(#${clip})" opacity="${k}" style="mix-blend-mode:multiply"/>`;

const f = (n: number) => n.toFixed(1);
type Pt = [number, number];

function defs(p: WrapPalette, id: string) {
  return `<defs>
<linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${p.dark}"/><stop offset="0.35" stop-color="${p.mid}"/><stop offset="1" stop-color="${p.light}"/></linearGradient>
<linearGradient id="${id}b" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${p.dark}"/><stop offset="0.4" stop-color="${p.mid}"/><stop offset="1" stop-color="${p.light}"/></linearGradient>
<linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.light}"/><stop offset="1" stop-color="${p.mid}"/></linearGradient>
<linearGradient id="${id}d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.light}"/><stop offset="0.65" stop-color="${p.mid}"/><stop offset="1" stop-color="${p.dark}"/></linearGradient>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a30" stop-opacity="0.14"/><stop offset="1" stop-color="#3a2a30" stop-opacity="0"/></linearGradient>
</defs>`;
}

/** Punto de una curva cuadrática */
const qAt = (a: Pt, c: Pt, b: Pt, t: number): Pt => [
  (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
  (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
];
const P = (p: Pt) => `${f(p[0])} ${f(p[1])}`;

/** Borde enrollado del papel: sombra fina + banda de luz */
function roll(d: string, p: WrapPalette) {
  return `<path d="${d}" fill="none" stroke="${p.dark}" stroke-opacity="0.16" stroke-width="13" stroke-linecap="round"/>
<path d="${d}" fill="none" stroke="${p.edge}" stroke-width="8" stroke-linecap="round"/>`;
}

/**
 * Capa trasera: el interior del cono, que solo se ve entre las flores.
 * Va de punta a punta del borde y no sube por encima de la copa, así no
 * sobresalen hojas ni láminas de papel alrededor del ramo.
 */
export function wrapBackSvg(wrap: string, g: WrapGeom): string {
  const p = WRAP_PALETTES[wrap] ?? WRAP_PALETTES.frosted;
  const { cx, cy, rx, ry } = g;
  const L: Pt = [cx - rx * 1.1, cy + ry * 0.06];
  const R: Pt = [cx + rx * 1.1, cy + ry * 0.0];
  const inner = `M${P(L)} C${P([cx - rx * 0.95, cy - ry * 0.55])} ${P([cx + rx * 0.95, cy - ry * 0.6])} ${P(R)} L${P([cx + 40, NECK_Y])} L${P([cx - 40, NECK_Y])} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW}"><defs><radialGradient id="ki" cx="0.5" cy="0.62" r="0.62"><stop offset="0" stop-color="${p.dark}"/><stop offset="1" stop-color="${p.mid}"/></radialGradient>
<linearGradient id="kh" x1="0" y1="0" x2="0" y2="1"><stop offset="0.35" stop-color="#3a1f2a" stop-opacity="0"/><stop offset="1" stop-color="#3a1f2a" stop-opacity="0.22"/></linearGradient>
<clipPath id="kclip"><path d="${inner}"/></clipPath></defs>
<g opacity="${p.alpha}"><path d="${inner}" fill="url(#ki)"/>${grainImage('kclip', p.grain * 0.8)}<path d="${inner}" fill="url(#kh)"/></g></svg>`;
}

/**
 * Capa delantera: cono de papel con las puntas abiertas hacia los lados
 * (forma de tulipán) que tapa la base de las flores, con tres caras de luz
 * distinta, borde enrollado y la cola de papel bajo el lazo.
 */
export function wrapFrontSvg(wrap: string, g: WrapGeom): string {
  const p = WRAP_PALETTES[wrap] ?? WRAP_PALETTES.frosted;
  const { cx, cy, rx, ry } = g;
  const s = Math.min(1.12, Math.max(0.82, rx / 300));
  const X = (dx: number) => cx + dx * s;
  const N = NECK_Y;
  // Borde superior: puntas altas a los lados, curva que baja hacia el centro
  const L: Pt = [cx - rx * 1.1, cy + ry * 0.06];
  const R: Pt = [cx + rx * 1.1, cy + ry * 0.0];
  const C: Pt = [cx - rx * 0.04, cy + ry * 0.98];
  const nl: Pt = [cx - 44, N + 4];
  const nr: Pt = [cx + 44, N + 4];
  // Cuerpo completo (sentido horario): borde superior → lado derecho → cuello → lado izquierdo
  const full = `M${P(L)} Q${P(C)} ${P(R)} C${P([R[0] + rx * 0.03, R[1] + (N - R[1]) * 0.45])} ${P([nr[0] + rx * 0.2, N - 30])} ${P(nr)} L${P(nl)} C${P([nl[0] - rx * 0.2, N - 30])} ${P([L[0] - rx * 0.03, L[1] + (N - L[1]) * 0.45])} ${P(L)} Z`;
  // Cara derecha en sombra (desde un punto del borde hasta el cuello)
  const fr = qAt(L, C, R, 0.68);
  const faceR = `M${P(fr)} Q${P(qAt(L, C, R, 0.84))} ${P(R)} C${P([R[0] + rx * 0.03, R[1] + (N - R[1]) * 0.45])} ${P([nr[0] + rx * 0.2, N - 30])} ${P(nr)} L${P([cx + 10, N + 4])} Z`;
  // Solapa izquierda: un pliego que cruza por encima, con su sombra
  const fl = qAt(L, C, R, 0.36);
  const flapC: Pt = [cx - rx * 0.12, fl[1] + (N - fl[1]) * 0.72];
  const flapEdge = `M${P(fl)} Q${P(flapC)} ${P([cx - 6, N + 4])}`;
  const flap = `M${P(L)} Q${P(qAt(L, C, R, 0.18))} ${P(fl)} Q${P(flapC)} ${P([cx - 6, N + 4])} L${P(nl)} C${P([nl[0] - rx * 0.2, N - 30])} ${P([L[0] - rx * 0.03, L[1] + (N - L[1]) * 0.45])} ${P(L)} Z`;
  // Cola: hojas que bajan desde el cuello y se abren un poco
  const T = N + TAIL;
  const tailL = `M${f(X(-44))} ${N} L${f(X(-104))} ${T - 22} L${f(X(-8))} ${T - 12} L${f(X(4))} ${N} Z`;
  const tailR = `M${f(X(-6))} ${N} L${f(X(18))} ${T - 8} L${f(X(110))} ${T - 32} L${f(X(46))} ${N} Z`;
  const tailC = `M${f(X(-22))} ${N} L${f(X(-52))} ${T} L${f(X(48))} ${T + 2} L${f(X(24))} ${N} Z`;
  const rim = `M${P(L)} Q${P(C)} ${P(R)}`;
  // Pliegues naturales: dobleces que nacen en el borde y convergen en el cuello,
  // con espaciado, curva e intensidad algo irregulares (deterministas)
  const PLEATS = 8;
  const jitter = [0.18, -0.22, 0.08, -0.12, 0.24, -0.06, 0.15, -0.2];
  const power = [0.75, 1, 0.6, 0.9, 0.7, 1, 0.65, 0.85];
  let pleats = '';
  for (let i = 1; i <= PLEATS; i++) {
    const t = (i + jitter[i - 1] * 0.6) / (PLEATS + 1);
    const top = qAt(L, C, R, t);
    const bot: Pt = [cx + (t - 0.5) * 64, N + 2];
    const mid: Pt = [(top[0] + bot[0]) / 2 + (t - 0.5) * rx * 0.22, (top[1] + bot[1]) / 2 + 12];
    const d = `M${P(top)} Q${P(mid)} ${P(bot)}`;
    const k = power[i - 1] * (0.55 + 0.45 * Math.sin(Math.PI * t)); // más marcados en el centro
    pleats += `<path d="${d}" fill="none" stroke="#3a1f2a" stroke-opacity="${(0.06 * k).toFixed(3)}" stroke-width="14" stroke-linecap="round" transform="translate(5 0)"/>`;
    pleats += `<path d="${d}" fill="none" stroke="#3a1f2a" stroke-opacity="${(0.05 * k).toFixed(3)}" stroke-width="3" stroke-linecap="round" transform="translate(1.6 0)"/>`;
    pleats += `<path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="${(0.32 * k).toFixed(3)}" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  // Sombra de contacto que el borde del papel proyecta sobre las flores (por
  // encima del borde): varias pasadas anchas y tenues imitan un desenfoque sin filtros
  let rimShade = '';
  for (const [w, dy] of [[18, 8], [34, 16], [54, 26]] as const)
    rimShade += `<path d="${rim}" transform="translate(0 ${-dy})" fill="none" stroke="url(#qrs)" stroke-width="${w}" stroke-linecap="butt"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW}"><defs>${defs(p, 'q').replace(/^<defs>|<\/defs>$/g, '')}
<linearGradient id="qrs" gradientUnits="userSpaceOnUse" x1="${f(L[0])}" y1="0" x2="${f(R[0])}" y2="0"><stop offset="0" stop-color="#3a1424" stop-opacity="0"/><stop offset="0.18" stop-color="#3a1424" stop-opacity="0.1"/><stop offset="0.82" stop-color="#3a1424" stop-opacity="0.1"/><stop offset="1" stop-color="#3a1424" stop-opacity="0"/></linearGradient>
<radialGradient id="qkey" cx="0.28" cy="0.18" r="0.75"><stop offset="0" stop-color="#fff8ee" stop-opacity="0.5"/><stop offset="0.55" stop-color="#fff8ee" stop-opacity="0"/></radialGradient>
<linearGradient id="qneck" gradientUnits="userSpaceOnUse" x1="0" y1="${f(C[1] * 0.5 + L[1] * 0.5)}" x2="0" y2="${N}"><stop offset="0" stop-color="#3a1f2a" stop-opacity="0"/><stop offset="1" stop-color="#3a1f2a" stop-opacity="0.16"/></linearGradient>
<radialGradient id="qbow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#3a1424" stop-opacity="0.2"/><stop offset="1" stop-color="#3a1424" stop-opacity="0"/></radialGradient>
<clipPath id="qbody"><path d="${full}"/></clipPath>
<clipPath id="qall"><path d="${full}"/><path d="${tailL}"/><path d="${tailR}"/><path d="${tailC}"/></clipPath>
</defs>
${rimShade}
<g opacity="${Math.min(1, p.alpha + 0.08)}">
<path d="${tailL}" fill="url(#qa)" stroke="${p.dark}" stroke-opacity="0.22" stroke-width="1.5"/>
<path d="${tailR}" fill="url(#qb)" stroke="${p.dark}" stroke-opacity="0.22" stroke-width="1.5"/>
<path d="${tailC}" fill="url(#qc)" stroke="${p.dark}" stroke-opacity="0.18" stroke-width="1.5"/>
<path d="M${f(X(-30))} ${N + 20} L${f(X(-44))} ${T - 16} M${f(X(30))} ${N + 20} L${f(X(60))} ${T - 24}" stroke="#3a1f2a" stroke-opacity="0.08" stroke-width="4"/>
<path d="${full}" fill="url(#qc)" stroke="${p.dark}" stroke-opacity="0.22" stroke-width="1.5" stroke-linejoin="round"/>
<g clip-path="url(#qbody)">${pleats}</g>
<path d="${faceR}" fill="${p.dark}" fill-opacity="0.16"/>
<path d="${flapEdge}" fill="none" stroke="#3a2a30" stroke-opacity="0.1" stroke-width="12" stroke-linecap="round"/>
<path d="${flap}" fill="url(#qa)" fill-opacity="0.96" stroke="${p.dark}" stroke-opacity="0.18" stroke-width="1.5" stroke-linejoin="round"/>
${grainImage('qall', p.grain)}
<g clip-path="url(#qbody)"><rect x="0" y="0" width="${CANVAS.w}" height="${CANVAS.h}" fill="url(#qkey)"/><rect x="0" y="0" width="${CANVAS.w}" height="${CANVAS.h}" fill="url(#qneck)"/></g>
<ellipse cx="${cx}" cy="${N + 34}" rx="${f(88 * s)}" ry="24" fill="url(#qbow)"/>
${roll(rim, p)}
<path d="${rim}" transform="translate(0 -3.5)" fill="none" stroke="${p.trim}" stroke-opacity="0.85" stroke-width="1.6" stroke-linecap="round"/>
</g></svg>`;
}

/** Etiqueta rosa que cuelga del lazo (sin marca: solo un corazón) */
export function tagSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 190">
<defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbd3de"/><stop offset="1" stop-color="#ef9fb5"/></linearGradient></defs>
<path d="M60 4 L60 40" stroke="#e7a0b3" stroke-width="2"/>
<path d="M22 40 h76 a8 8 0 0 1 8 8 v122 a8 8 0 0 1 -8 8 h-76 a8 8 0 0 1 -8 -8 v-122 a8 8 0 0 1 8 -8 z" fill="url(#t)"/>
<circle cx="60" cy="56" r="5" fill="#fff" fill-opacity="0.85"/>
<path d="M60 118 C 44 106 40 94 48 88 C 53 84 58 87 60 91 C 62 87 67 84 72 88 C 80 94 76 106 60 118 Z" fill="#fff" fill-opacity="0.9"/>
<path d="M36 140 h48 M42 152 h36" stroke="#fff" stroke-opacity="0.75" stroke-width="3" stroke-linecap="round"/>
</svg>`;
}

export const svgUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Miniatura del envoltorio para el menú */
export function wrapThumb(wrap: string): string {
  const g = { cx: 500, cy: 500, rx: 300, ry: 220 };
  const strip = (svg: string) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
  const back = strip(wrapBackSvg(wrap, g));
  const front = strip(wrapFrontSvg(wrap, g)).replace(/id="q/g, 'id="z').replace(/url\(#q/g, 'url(#z');
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="80 300 840 790">${back}${front}</svg>`);
}
