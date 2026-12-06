import { content } from '../config/content';

/**
 * ¿Hay que calmar las animaciones? Solo si la configuración pide respetar
 * «reducir movimiento» (content.respectReducedMotion) y el sistema lo tiene
 * activado. Por defecto la página siempre anima: es un regalo y las
 * animaciones son parte de él (en Windows, «Efectos de animación» desactivado
 * hace que el navegador pida reducir movimiento aunque nadie lo haya elegido).
 */
const CALM = (() => {
  if (!content.respectReducedMotion) return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
})();

export function useCalm(): boolean {
  return CALM;
}

/** Marca <html class="calm"> para que el CSS también se calme */
export function applyCalmClass() {
  document.documentElement.classList.toggle('calm', CALM);
}
