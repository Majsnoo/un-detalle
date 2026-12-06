import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { content } from '../config/content';

/*
 * Sobre (foto con sello de cera) junto al ramo. Secuencia al tocarlo:
 *   1. el sello brilla y se desvanece,
 *   2. el sobre se inclina y se abre,
 *   3. la carta sale despacio,
 *   4. la carta se despliega (dos pliegues),
 *   5. aparece la dedicatoria línea a línea.
 * La foto es una sola imagen: las solapas no se separan físicamente; la
 * apertura se sugiere con el sello, la inclinación y la salida de la carta.
 */

type Phase = 'closed' | 'seal' | 'out' | 'open';

export function Envelope({ onOpened }: { onOpened: () => void }) {
  const [phase, setPhase] = useState<Phase>('closed');
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const open = () => {
    if (phase !== 'closed') return;
    clear();
    setPhase('seal');
    timers.current.push(window.setTimeout(() => setPhase('out'), 900));
    timers.current.push(window.setTimeout(() => setPhase('open'), 2100));
    onOpened();
  };

  const close = () => {
    clear();
    setPhase('closed');
  };

  useEffect(() => {
    if (phase === 'closed') return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [phase]);

  const { greeting, paragraphs, signature, envelopeLabel } = content.letter;

  return (
    <>
      <motion.button
        className="envelope"
        onClick={open}
        aria-label={envelopeLabel}
        whileHover={{ y: -6, rotate: -2 }}
        whileTap={{ scale: 0.96 }}
        animate={phase === 'closed' ? { y: [0, -4, 0] } : { rotate: -6, y: -10 }}
        transition={phase === 'closed' ? { duration: 3.5, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.6 }}
      >
        <img src="assets/decorations/envelope.webp" alt="" draggable={false} />
        <motion.span className="envelope__glow" animate={phase === 'seal' ? { opacity: [0, 1, 0], scale: [0.6, 1.6, 2] } : { opacity: 0 }} transition={{ duration: 0.9 }} />
      </motion.button>

      {createPortal(
      <AnimatePresence>
        {(phase === 'out' || phase === 'open') && (
          <motion.div className="letter-modal" role="dialog" aria-modal="true" aria-label={greeting} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }} onClick={close}>
            <motion.article
              className="letter"
              onClick={(e) => e.stopPropagation()}
              initial={{ y: 220, scale: 0.55, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 80, opacity: 0, scale: 0.9, transition: { duration: 0.35 } }}
              transition={{ duration: 1.1, ease: [0.2, 0.7, 0.25, 1] }}
            >
              {/* Pliegues: la mitad superior e inferior se despliegan */}
              <motion.div className="letter__fold letter__fold--top" initial={{ rotateX: 0 }} animate={{ rotateX: phase === 'open' ? -180 : 0 }} transition={{ duration: 0.9, ease: 'easeInOut' }} />
              <motion.div className="letter__fold letter__fold--bottom" initial={{ rotateX: 0 }} animate={{ rotateX: phase === 'open' ? 180 : 0 }} transition={{ duration: 0.9, ease: 'easeInOut', delay: 0.25 }} />
              <div className="letter__body">
                <motion.h2 className="letter__greeting" initial={{ opacity: 0 }} animate={{ opacity: phase === 'open' ? 1 : 0 }} transition={{ delay: 0.9, duration: 0.8 }}>
                  {greeting}
                </motion.h2>
                {paragraphs.map((p, i) => (
                  <motion.p key={i} initial={{ opacity: 0, y: 8 }} animate={phase === 'open' ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }} transition={{ delay: 1.3 + i * 0.7, duration: 0.9 }}>
                    {p}
                  </motion.p>
                ))}
                {signature && (
                  <motion.p className="letter__sign" initial={{ opacity: 0 }} animate={{ opacity: phase === 'open' ? 1 : 0 }} transition={{ delay: 1.3 + paragraphs.length * 0.7 }}>
                    {signature}
                  </motion.p>
                )}
              </div>
              <button className="letter__close" onClick={close} aria-label="Cerrar la carta">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body,
      )}
    </>
  );
}
