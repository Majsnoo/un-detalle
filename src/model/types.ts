import type { ColorId, DecoId, SpeciesId } from '../data/catalog';

/** Una flor del ramo. dx/dy/scale/rot son ajustes manuales sobre la posición automática. */
export interface FlowerItem {
  uid: string;
  species: SpeciesId;
  color: ColorId;
  dx: number;
  dy: number;
  scale: number;
  rot: number;
}

export interface DecoItem {
  uid: string;
  id: DecoId;
  dx: number;
  dy: number;
}

export interface Composition {
  flowers: FlowerItem[];
  wrap: string;
  ribbon: string;
  decos: DecoItem[];
}

/** Lienzo lógico del ramo (todas las posiciones se expresan en estas unidades) */
export const CANVAS = { w: 1000, h: 1100 } as const;
