import { RAW_ASSETS, type AssetKey } from './assets.generated';

/*
 * Catálogo floral construido SOLO con los recursos que existen en /public/assets.
 * Las variantes de color son fotos distintas (no filtros CSS). Los colores que
 * no tienen foto no se ofrecen; están documentados en RECURSOS.md.
 */

export type ColorId = 'rosa-pastel' | 'rosa-intenso' | 'blanco' | 'crema' | 'rojo' | 'lavanda' | 'amarillo-suave';

export const COLORS: Record<ColorId, { label: string; swatch: string }> = {
  'rosa-pastel': { label: 'Rosa pastel', swatch: '#f4b9c8' },
  'rosa-intenso': { label: 'Rosa intenso', swatch: '#d63f74' },
  blanco: { label: 'Blanco', swatch: '#fbfaf7' },
  crema: { label: 'Crema', swatch: '#f4e7cf' },
  rojo: { label: 'Rojo', swatch: '#a3172b' },
  lavanda: { label: 'Lavanda', swatch: '#a996d8' },
  'amarillo-suave': { label: 'Amarillo suave', swatch: '#f6e3a0' },
};

export type SpeciesId = 'rosa' | 'lirio' | 'tulipan' | 'peonia' | 'hortensia' | 'margarita' | 'lavanda' | 'paniculata' | 'orquidea';

export interface Variant {
  color: ColorId;
  asset: AssetKey;
}

export interface Species {
  id: SpeciesId;
  name: string;
  /** Diámetro visual de la flor (en unidades del lienzo 1000 × 1100) */
  head: number;
  /** Prioridad de posición: alto = centro del ramo; bajo = borde (relleno) */
  centrality: number;
  variants: Variant[];
}

export const SPECIES: Species[] = [
  {
    id: 'rosa', name: 'Rosas', head: 178, centrality: 0.7,
    variants: [
      { color: 'rosa-pastel', asset: 'flowers/rose-pink' },
      { color: 'rosa-intenso', asset: 'flowers/rose-hot-pink' },
      { color: 'rojo', asset: 'flowers/rose-red' },
      { color: 'blanco', asset: 'flowers/rose-white' },
    ],
  },
  {
    id: 'lirio', name: 'Lirios orientales', head: 235, centrality: 0.55,
    variants: [
      { color: 'blanco', asset: 'flowers/lily-white' },
      { color: 'rosa-pastel', asset: 'flowers/lily-pink' },
    ],
  },
  {
    id: 'peonia', name: 'Peonías', head: 205, centrality: 0.9,
    variants: [
      { color: 'rosa-pastel', asset: 'flowers/peony-pink' },
      { color: 'blanco', asset: 'flowers/peony-white' },
    ],
  },
  {
    id: 'hortensia', name: 'Hortensias', head: 205, centrality: 0.85,
    variants: [
      { color: 'rosa-pastel', asset: 'flowers/hydrangea-pink' },
      { color: 'lavanda', asset: 'flowers/hydrangea-purple' },
    ],
  },
  {
    id: 'tulipan', name: 'Tulipanes', head: 150, centrality: 0.45,
    variants: [
      { color: 'rosa-pastel', asset: 'flowers/tulip-pink' },
      { color: 'crema', asset: 'flowers/tulip-cream' },
    ],
  },
  {
    id: 'orquidea', name: 'Orquídeas', head: 175, centrality: 0.5,
    variants: [
      { color: 'blanco', asset: 'flowers/orchid-white' },
      { color: 'rosa-intenso', asset: 'flowers/orchid-pink' },
    ],
  },
  { id: 'margarita', name: 'Margaritas', head: 190, centrality: 0.3, variants: [{ color: 'blanco', asset: 'flowers/daisy' }] },
  { id: 'lavanda', name: 'Lavanda', head: 200, centrality: 0.1, variants: [{ color: 'lavanda', asset: 'flowers/lavender' }] },
  { id: 'paniculata', name: 'Paniculata', head: 220, centrality: 0, variants: [{ color: 'blanco', asset: 'flowers/babys-breath' }] },
];

export const SPECIES_BY_ID = new Map(SPECIES.map((s) => [s.id, s]));

export interface OptionItem {
  id: string;
  name: string;
  asset: AssetKey;
}

/** Envoltorios digitales (vector): ver src/lib/wrapArt.ts */
export const WRAPS: { id: string; name: string }[] = [
  { id: 'frosted', name: 'Blanco esmerilado' },
  { id: 'pink', name: 'Rosa pastel' },
  { id: 'white', name: 'Blanco perla' },
  { id: 'cream', name: 'Crema' },
  { id: 'kraft', name: 'Kraft elegante' },
  { id: 'transparent', name: 'Translúcido' },
  { id: 'pink-transparent', name: 'Rosa translúcido' },
  { id: 'lavender', name: 'Lavanda' },
  { id: 'black', name: 'Negro de lujo' },
];

export const RIBBONS: OptionItem[] = [
  { id: 'pink', name: 'Satén rosa', asset: 'ribbons/pink' },
  { id: 'white', name: 'Satén blanco', asset: 'ribbons/white' },
  { id: 'red', name: 'Satén rojo', asset: 'ribbons/red' },
  { id: 'gold', name: 'Cinta dorada', asset: 'ribbons/gold' },
  { id: 'lace', name: 'Encaje', asset: 'ribbons/lace' },
  { id: 'double-pink', name: 'Lazo doble', asset: 'ribbons/double-pink' },
];

export type DecoId = 'pearls' | 'butterfly-pink' | 'butterfly-gold' | 'heart-gold' | 'gem' | 'tags' | 'card' | 'eucalyptus';

export interface Deco {
  id: DecoId;
  name: string;
  asset: AssetKey;
  /** Ancho en unidades del lienzo y posición por defecto (centro) */
  w: number;
  x: number;
  y: number;
  rot: number;
  /** Delante o detrás de las flores */
  front: boolean;
}

export const DECOS: Deco[] = [
  { id: 'pearls', name: 'Perlas', asset: 'decorations/pearls', w: 120, x: 365, y: 640, rot: -8, front: true },
  { id: 'butterfly-pink', name: 'Mariposa rosa', asset: 'decorations/butterfly-pink', w: 105, x: 690, y: 330, rot: 14, front: true },
  { id: 'butterfly-gold', name: 'Mariposa dorada', asset: 'decorations/butterfly-gold', w: 115, x: 300, y: 360, rot: -16, front: true },
  { id: 'heart-gold', name: 'Corazón dorado', asset: 'decorations/heart-gold', w: 70, x: 440, y: 1105, rot: -6, front: true },
  { id: 'gem', name: 'Corazón de cristal', asset: 'decorations/gem', w: 66, x: 500, y: 985, rot: 0, front: true },
  { id: 'tags', name: 'Etiquetas', asset: 'decorations/tags', w: 110, x: 600, y: 1100, rot: 8, front: true },
  { id: 'card', name: 'Tarjeta «Para ti»', asset: 'decorations/card', w: 190, x: 715, y: 700, rot: 10, front: true },
  { id: 'eucalyptus', name: 'Eucalipto', asset: 'foliage/eucalyptus', w: 0, x: 0, y: 0, rot: 0, front: false },
];

export function asset(key: AssetKey) {
  return RAW_ASSETS[key] as { path: string; width: number; height: number; anchorX?: number; anchorY?: number; headWidth?: number; pad?: number };
}

export function variantOf(species: SpeciesId, color: ColorId): Variant | undefined {
  return SPECIES_BY_ID.get(species)?.variants.find((v) => v.color === color);
}
