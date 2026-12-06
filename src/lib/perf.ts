/** Detección simple de equipos modestos para reducir efectos automáticamente */
export function isLowPower(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  return cores <= 4 || mem <= 3 || nav.connection?.saveData === true;
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
let n = 0;
export const nid = () => ++n;

/** Piezas de partículas útiles (las demás del recorte son demasiado pequeñas) */
export const PETAL_SPRITES = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `assets/particles/petals-${i}.webp`);
export const HEART_SPRITES = [2, 3, 4, 5].map((i) => `assets/particles/hearts-${i}.webp`);
export const SPARKLE_SPRITES = [3, 4, 5, 6].map((i) => `assets/particles/sparkles-${i}.webp`);
