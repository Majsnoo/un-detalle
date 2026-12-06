import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { content } from '../config/content';

/*
 * Sobre (foto con sello de cera) junto al ramo. Al tocarlo, la carta se abre
 * al instante con todo el texto visible (solo una entrada rápida de 0,25 s),
 * sin esperas: el sello brilla mientras tanto y caen pétalos.
 */

export function Envelope({ onOpened }: { onOpened: () => void }) {
  const [open, setOpen] = useState(false);

  const show = () => {
    if (open) return;
    setOpen(true);
    onOpened();
  };

  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  const { greeting, paragraphs, signature, envelopeLabel } = content.letter;

  return (
    <>
      <motion.button
        className="envelope"
        onClick={show}
        aria-label={envelopeLabel}
        whileHover={{ y: -6, rotate: -2 }}
        whileTap={{ scale: 0.96 }}
        animate={!open ? { y: [0, -4, 0] } : { rotate: -6, y: -10 }}
        transition={!open ? { duration: 3.5, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.3 }}
      >
        <img src="assets/decorations/envelope.webp" alt="" draggable={false} />
        <motion.span className="envelope__glow" animate={open ? { opacity: [0, 1, 0], scale: [0.6, 1.6, 2] } : { opacity: 0 }} transition={{ duration: 0.6 }} />
      </motion.button>

      {createPortal(
      <AnimatePresence>
        {open && (
          <motion.div className="letter-modal" role="dialog" aria-modal="true" aria-label={greeting} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} exit={{ opacity: 0, transition: { duration: 0.25 } }} onClick={close}>
            <motion.article
              className="letter"
              onClick={(e) => e.stopPropagation()}
              initial={{ y: 24, scale: 0.96, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 24, opacity: 0, scale: 0.97, transition: { duration: 0.25 } }}
              transition={{ duration: 0.25, ease: [0.2, 0.7, 0.25, 1] }}
            >
              <div className="letter__body">
                <h2 className="letter__greeting">{greeting}</h2>
                {paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {signature && <p className="letter__sign">{signature}</p>}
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
