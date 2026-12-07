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

  letter: {
    envelopeLabel: 'Abrir la carta',
    greeting: 'Para ti',
    paragraphs: [
      'No necesitaba una ocasión especial para darte flores aunque estas son virtuales quería darte un detallito. Simplemente quería regalarte algo bonito y, con suerte, hacerte sonreír ya que tienes la sonrisa más linda de este mundo.',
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
