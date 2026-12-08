/**
 * TEXTOS DE LA PÁGINA: edítalos aquí.
 */
export const content = {
  title: 'Un pequeñito regalo para ti',
  /**
   * false (recomendado para el regalo): las animaciones se ven siempre.
   * true: si el dispositivo tiene «reducir movimiento» activado (en Windows,
   * «Efectos de animación» apagado) se quitan el fondo animado y la intro.
   */
  respectReducedMotion: false,
  skipIntro: 'Saltar',
  tapHint: 'Toca el ramo o cualquier flor',

  /** Pantalla de inicio */
  start: {
    title: 'Un pequeñito regalo para ti',
    button: 'Da click aquí',
  },

  buttons: {
    customize: 'Personaliza tu ramo ♡',
    done: 'Listo',
    petals: 'Lluvia de pétalos',
  },

  /** Sorpresa final («He terminado mi ramo ♡» en la floristería) */
  finale: {
    button: 'He terminado mi ramo ♡',
    title: 'Ahora sí, es tan único como tú.',
    message: 'Espero que te haya gustado este pequeño detalle. Solo quería hacerte sonreír. ♡',
    save: 'Guardar recuerdo',
    back: 'Seguir personalizando',
  },

  letter: {
    envelopeLabel: 'Abrir la carta',
    greeting: 'Para ti',
    paragraphs: [
      'No necesitaba una ocasión especial para darte flores. Aunque estas son virtuales, quería darte un detallito. Simplemente quería regalarte algo bonito y, con suerte, hacerte sonreír.',
      'Lo mejor de estas flores es que nunca se marchitarán, y puedes hacerlas tan bonitas como quieras.',
      'Espero que te guste este pequeñito detalle. ♡',
    ],
    /** Firma opcional ('' para ocultarla) */
    signature: '',
  },

  surprises: {
    butterflyAfterTouches: 5,
    completeBouquetAt: 15,
  },

} as const;
