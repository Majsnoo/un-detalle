import type { Composition } from '../model/types';
import { downloadBlob, renderBouquetPng } from './exportPng';

const NAME = 'mi-ramo.png';

/**
 * La foto del ramo se prepara antes del toque: Safari solo abre el menú de
 * compartir si se pide justo al tocar, sin esperar a que se dibuje la imagen.
 * Se guarda una por composición (el almacén crea una composición nueva en cada cambio).
 */
let cache: { comp: Composition; file?: File; job: Promise<File> } | null = null;

export function prepareBouquetFile(comp: Composition): Promise<File> {
  if (cache?.comp !== comp) {
    const entry: NonNullable<typeof cache> = {
      comp,
      job: renderBouquetPng(comp, 1).then((blob) => new File([blob], NAME, { type: 'image/png' })),
    };
    entry.job.then(
      (file) => (entry.file = file),
      () => cache === entry && (cache = null),
    );
    cache = entry;
  }
  return cache.job;
}

/** La foto ya lista (sin esperar), si la hay */
export const readyBouquetFile = (comp: Composition) => (cache?.comp === comp ? cache.file : undefined);

export type SendResult = 'shared' | 'cancelled' | 'retry' | 'saved';

/**
 * Abre el menú de compartir del dispositivo con la foto del ramo.
 * - 'retry': el navegador no dejó abrirlo porque la foto tardó; al tocar otra vez ya está lista.
 * - 'saved': el navegador no sabe compartir imágenes (o falló): se descarga la foto.
 */
export async function sendBouquet(comp: Composition, secondTry: boolean): Promise<SendResult> {
  // sin esperas antes de navigator.share cuando la foto ya está lista
  const file = readyBouquetFile(comp) ?? (await prepareBouquetFile(comp));
  const data: ShareData = { files: [file] };
  if (navigator.canShare?.(data)) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      const name = (e as Error | null)?.name;
      if (name === 'AbortError') return 'cancelled';
      if (name === 'NotAllowedError' && !secondTry) return 'retry';
    }
  }
  downloadBlob(file, NAME);
  return 'saved';
}
