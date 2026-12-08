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
  /** Derechos de autor: abajo, centrado y muy tenue en todas las pantallas */
  copyright: 'Angel Majano - Copyright',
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

  /**
   * Cartita en una esquina: invita a enviar el ramo. En computadora se ve abierta
   * junto al ramo; en el teléfono es una notita doblada que se abre al tocarla.
   */
  note: {
    folded: 'Léeme ♡',
    text: 'Puedes personalizar este ramo como a ti más te guste. Cuando termines, si quieres, puedes enviarme cómo te quedó tu ramo.',
    button: 'Enviar ramo',
    preparing: 'Preparando…',
    again: 'Toca otra vez',
    saved: 'Imagen guardada ♡',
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
      'No necesitaba una ocasión especial para darte flores. Aunque estas son virtuales, quería darte un detallito. Simplemente quería regalarte algo bonito y, con suerte, hacerte sonreír. ya que tienes la sonrisa mas linda de este mundo.',
      'Lo mejor de estas flores es que nunca se marchitarán, y puedes hacerlas tan bonitas como quieras.',
      'Espero que te guste este pequeñito detalle. ♡',
    ],
    /** Firma opcional ('' para ocultarla) */
    signature: 'ATT: Angel Majano',
  },

  surprises: {                                                                    
    butterflyAfterTouches: 5,
    completeBouquetAt: 15,
  },

} as const;
