import type { ColorId, SpeciesId } from '../data/catalog';
import type { Composition, FlowerItem } from './types';

let seq = 0;
export const uid = (p = 'f') => `${p}${Date.now().toString(36)}${(++seq).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const flower = (species: SpeciesId, color: ColorId): FlowerItem => ({ uid: uid(), species, color, dx: 0, dy: 0, scale: 1, rot: 0 });

/** Ramo original: papel blanco esmerilado, rosas rosadas, lirios blancos y rosados, mucha paniculata y lazo de satén rosa */
export function originalComposition(): Composition {
  return {
    flowers: [
      flower('lirio', 'blanco'),
      flower('rosa', 'rosa-pastel'),
      flower('lirio', 'blanco'),
      flower('rosa', 'rosa-pastel'),
      flower('rosa', 'rosa-pastel'),
      flower('lirio', 'rosa-pastel'),
      flower('rosa', 'rosa-pastel'),
      flower('lirio', 'rosa-pastel'),
      flower('paniculata', 'blanco'),
      flower('paniculata', 'blanco'),
      flower('paniculata', 'blanco'),
      flower('paniculata', 'blanco'),
    ],
    wrap: 'frosted',
    ribbon: 'pink',
    decos: [],
  };
}
