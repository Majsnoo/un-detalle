import { describe, expect, it } from 'vitest';
import { SPECIES } from '../data/catalog';
import { flower, originalComposition } from './defaults';
import { computeLayout } from './layout';
import { isValid } from './store';
import { CANVAS, type Composition } from './types';

const all = (c: Composition) => computeLayout(c).items;

describe('computeLayout', () => {
  it('coloca cada flor una sola vez, con números finitos', () => {
    const c = originalComposition();
    const items = all(c).filter((i) => i.kind === 'flower');
    expect(items).toHaveLength(c.flowers.length);
    expect(new Set(items.map((i) => i.uid)).size).toBe(c.flowers.length);
    for (const i of all(c)) for (const v of [i.x, i.y, i.w, i.h, i.rot, i.z]) expect(Number.isFinite(v)).toBe(true);
  });

  it('mantiene las cabezas de las flores dentro del lienzo con 1 a 30 flores', () => {
    for (const n of [1, 2, 5, 12, 20, 30]) {
      const c = originalComposition();
      c.flowers = Array.from({ length: n }, (_, k) => {
        const sp = SPECIES[k % SPECIES.length];
        return flower(sp.id, sp.variants[0].color);
      });
      for (const i of all(c).filter((x) => x.kind === 'flower')) {
        const cx = i.x + i.w * 0.5;
        const cy = i.y + i.h * 0.45;
        expect(cx).toBeGreaterThan(0);
        expect(cx).toBeLessThan(CANVAS.w);
        expect(cy).toBeGreaterThan(0);
        expect(cy).toBeLessThan(CANVAS.h);
      }
    }
  });

  it('ordena de atrás hacia delante: papel trasero < follaje < flores < papel delantero < lazo', () => {
    const c = originalComposition();
    c.decos = [{ uid: 'd1', id: 'eucalyptus', dx: 0, dy: 0 }];
    const items = all(c);
    const z = (k: string) => items.filter((i) => i.kind === k).reduce((m, i) => Math.min(m, i.z), Infinity);
    const zMax = (k: string) => Math.max(...items.filter((i) => i.kind === k).map((i) => i.z));
    expect(z('wrap-back')).toBeLessThan(z('foliage'));
    expect(zMax('foliage')).toBeLessThan(z('flower'));
    expect(Math.max(...items.filter((i) => i.kind === 'flower').map((i) => i.z))).toBeLessThan(z('wrap-front'));
    expect(z('wrap-front')).toBeLessThan(z('ribbon'));
    const zs = items.map((i) => i.z);
    expect([...zs].sort((a, b) => a - b)).toEqual(zs);
  });

  it('las flores protagonistas quedan más al centro que el relleno', () => {
    const c = originalComposition();
    c.flowers = [flower('paniculata', 'blanco'), flower('paniculata', 'blanco'), flower('peonia', 'rosa-pastel'), flower('paniculata', 'blanco'), flower('paniculata', 'blanco')];
    const { items, dome } = computeLayout(c);
    const dist = (i: (typeof items)[number]) => Math.hypot(i.x + i.w * (i.originX ?? 0.5) - dome.cx, i.y + i.h * 0.45 - dome.cy);
    const peony = items.find((i) => i.asset === 'flowers/peony-pink')!;
    const fillers = items.filter((i) => i.asset === 'flowers/babys-breath');
    expect(Math.min(...fillers.map(dist))).toBeGreaterThan(dist(peony));
  });

  it('aplica los ajustes manuales de posición, tamaño y giro', () => {
    const c = originalComposition();
    const base = all(c).find((i) => i.uid === c.flowers[0].uid)!;
    c.flowers[0] = { ...c.flowers[0], dx: 40, dy: -20, scale: 1.5, rot: 20 };
    const moved = all(c).find((i) => i.uid === c.flowers[0].uid)!;
    expect(moved.w).toBeCloseTo(base.w * 1.5, 5);
    expect(moved.rot).toBeCloseTo(base.rot + 20, 5);
  });

  it('sin follaje por defecto; «Eucalipto» añade ramitas solo por arriba', () => {
    const c = originalComposition();
    c.decos = [];
    expect(all(c).filter((i) => i.kind === 'foliage')).toHaveLength(0);
    c.decos = [{ uid: 'd1', id: 'eucalyptus', dx: 0, dy: 0 }];
    const { items, dome } = computeLayout(c);
    const leaves = items.filter((i) => i.kind === 'foliage');
    expect(leaves).toHaveLength(3);
    // ninguna ramita se sale por los lados de la copa
    for (const l of leaves) expect(Math.abs(l.x + l.w / 2 - dome.cx)).toBeLessThan(dome.rx * 0.75);
  });
});

describe('isValid', () => {
  it('acepta el ramo original y rechaza datos corruptos', () => {
    expect(isValid(originalComposition())).toBe(true);
    expect(isValid(null)).toBe(false);
    expect(isValid({ flowers: 'x' })).toBe(false);
    const bad = originalComposition();
    (bad.flowers[0] as { species: string }).species = 'cactus';
    expect(isValid(bad)).toBe(false);
  });
});
