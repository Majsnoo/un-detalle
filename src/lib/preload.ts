import { computeLayout } from '../model/layout';
import type { Composition } from '../model/types';
import { HEART_SPRITES, PETAL_SPRITES, SPARKLE_SPRITES } from './perf';

/*
 * Precarga y decodifica las imágenes del ramo mientras se ve la pantalla de
 * inicio (tiempo muerto antes del toque). Sin esto, el navegador las descargaba
 * y decodificaba justo cuando el ramo empezaba a aparecer y la transición daba
 * tirones. Se guardan las referencias para que no se descarten antes de usarse.
 */
const keep: HTMLImageElement[] = [];

export function preloadBouquet(comp: Composition) {
  const srcs = new Set<string>();
  for (const p of computeLayout(comp).items) if (p.src && !p.svg) srcs.add(p.src);
  [...PETAL_SPRITES, ...HEART_SPRITES, ...SPARKLE_SPRITES, 'assets/decorations/envelope.webp'].forEach((s) => srcs.add(s));
  for (const src of srcs) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    keep.push(img);
    img.decode?.().catch(() => {
      /* si falla, la imagen se cargará normalmente al usarse */
    });
  }
}
