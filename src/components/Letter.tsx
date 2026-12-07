import { AnimatePresence, motion } from 'framer-motion';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { content } from '../config/content';
import { useCalm } from '../lib/motion';

/*
 * Sobre (foto) junto al ramo. Al tocarlo se abre una escena de papelería:
 *   1. aparece un sobre de papel rosado con sello de cera en forma de corazón,
 *   2. el sello se quiebra y la solapa se abre,
 *   3. la hoja sale del sobre,
 *   4. la carta pasa al frente y el texto aparece palabra por palabra.
 * Está legible en ~1,4 s; «Mostrar todo» (o tocar la carta) completa al instante.
 * Las siguientes veces la carta sale directa con todo el texto. Todo se anima
 * con transform y opacity (tarjeta gráfica). El mensaje no se modifica.
 */

type Phase = 'closed' | 'enter' | 'seal' | 'flap' | 'rise' | 'read';
/** Momento (ms desde el toque) en que empieza cada fase */
const AT: [Phase, number][] = [
  ['seal', 300],
  ['flap', 480],
  ['rise', 880],
  ['read', 1280],
];
const WORD_MS = 30;
const TEXT_START = 380;

/** Sello de cera con un corazón en relieve (vector propio) */
export function WaxSeal({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="wax" cx="0.42" cy="0.38" r="0.62">
          <stop offset="0" stopColor="#c22f4f" />
          <stop offset="0.7" stopColor="#9b1a37" />
          <stop offset="1" stopColor="#73102a" />
        </radialGradient>
        <linearGradient id="waxHeart" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d4455f" />
          <stop offset="1" stopColor="#8a1632" />
        </linearGradient>
      </defs>
      <path
        d="M50 5c8 0 11 4 18 5 7 1 12 6 15 12 3 6 9 9 10 17 1 7-2 11-1 18 1 7-4 12-8 17-4 5-6 11-14 14-7 3-12 2-19 3-7 1-11 4-18 2-8-2-11-8-16-12-5-5-12-8-13-16-1-7 3-12 3-19 0-7-3-12 1-18 4-6 11-8 15-13 5-5 9-9 17-10 4 0 7 1 10 1z"
        fill="url(#wax)"
      />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#5c0a1f" strokeOpacity="0.35" strokeWidth="3.2" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="1.4" transform="translate(-0.8 -0.8)" />
      <path d="M50 69C36 59 30 52 30 44c0-6 4-10 9.5-10 4.5 0 8 3 10.5 7 2.5-4 6-7 10.5-7C66 34 70 38 70 44c0 8-6 15-20 25z" fill="#5c0a1f" fillOpacity="0.38" transform="translate(1.4 1.6)" />
      <path d="M50 69C36 59 30 52 30 44c0-6 4-10 9.5-10 4.5 0 8 3 10.5 7 2.5-4 6-7 10.5-7C66 34 70 38 70 44c0 8-6 15-20 25z" fill="url(#waxHeart)" />
      <path d="M34.5 41c1-3.5 3.5-5 6.5-5" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      <path d="M22 26c5-8 13-13 22-14" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Adorno fino para las esquinas de la carta */
function Corner({ className }: { className: string }) {
  return (
    <svg className={`letter__corner ${className}`} viewBox="0 0 60 60" aria-hidden="true">
      <path d="M4 40C4 18 18 4 40 4" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M9 32c3-10 11-18 23-23" fill="none" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.7" />
      <path d="M40 4c5 0 8 2 9 5-3 1-7 0-9-5zM4 40c0 5 2 8 5 9 1-3 0-7-5-9z" fill="currentColor" fillOpacity="0.55" />
      <circle cx="17" cy="17" r="1.6" fill="currentColor" fillOpacity="0.6" />
    </svg>
  );
}

/** Sobre abierto en escena (vector + texturas del paquete de mejoras) */
function EnvelopeScene() {
  const tex = (href: string, clip: string, k: number, h = 100) => (
    <image href={href} x="0" y="0" width="145" height={h} preserveAspectRatio="none" clipPath={`url(#${clip})`} opacity={k} style={{ mixBlendMode: 'multiply' }} />
  );
  return (
    <div className="envscene" aria-hidden="true">
      {/* interior y espalda del sobre */}
      <svg className="envscene__back" viewBox="0 0 145 100">
        <defs>
          <linearGradient id="envIn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e9c6c6" />
            <stop offset="1" stopColor="#f3dcd6" />
          </linearGradient>
          <clipPath id="envBackClip">
            <rect x="0" y="0" width="145" height="100" rx="3" />
          </clipPath>
        </defs>
        <rect x="0" y="0" width="145" height="100" rx="3" fill="url(#envIn)" />
        {tex('assets/textures/paper-cream.webp', 'envBackClip', 0.5)}
        <rect x="0" y="0" width="145" height="34" fill="#5a2533" fillOpacity="0.1" />
      </svg>
      {/* la hoja que sale del sobre */}
      <div className="envscene__peek">
        <span />
        <span />
        <span />
      </div>
      {/* bolsillo delantero: solapas laterales e inferior con sombras entre ellas */}
      <svg className="envscene__front" viewBox="0 0 145 100">
        <defs>
          <linearGradient id="envL" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f0b8c4" />
            <stop offset="1" stopColor="#f7cdd5" />
          </linearGradient>
          <linearGradient id="envR" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#e9a9b7" />
            <stop offset="1" stopColor="#f4c4ce" />
          </linearGradient>
          <linearGradient id="envB" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#eeb2bf" />
            <stop offset="1" stopColor="#f8d2da" />
          </linearGradient>
          <clipPath id="envFrontClip">
            <path d="M0 0L72.5 56L0 100ZM145 0L72.5 56L145 100ZM0 100L72.5 44L145 100Z" />
          </clipPath>
        </defs>
        <path d="M0 0L72.5 56L0 100Z" fill="url(#envL)" />
        <path d="M145 0L72.5 56L145 100Z" fill="url(#envR)" />
        <path d="M0 100L72.5 44L145 100Z" fill="#5a2533" fillOpacity="0.16" transform="translate(0 -1.6)" />
        <path d="M0 100L72.5 44L145 100Z" fill="url(#envB)" />
        {tex('assets/textures/paper-blush.webp', 'envFrontClip', 0.6)}
        <path d="M0 100L72.5 44L145 100" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="0.5" />
      </svg>
      {/* solapa superior: se abre girando sobre su borde */}
      <svg className="envscene__flap" viewBox="0 0 145 60" preserveAspectRatio="none">
        <defs>
          <linearGradient id="envT" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6c7d1" />
            <stop offset="1" stopColor="#eaa7b6" />
          </linearGradient>
          <clipPath id="envFlapClip">
            <path d="M0 0L72.5 56L145 0Z" />
          </clipPath>
        </defs>
        <path d="M0 0L72.5 58L145 0Z" fill="#5a2533" fillOpacity="0.16" />
        <path d="M0 0L72.5 56L145 0Z" fill="url(#envT)" />
        {tex('assets/textures/paper-blush.webp', 'envFlapClip', 0.6, 60)}
      </svg>
      <WaxSeal className="envscene__seal" />
    </div>
  );
}

export function Envelope({ onOpened }: { onOpened: () => void }) {
  const calm = useCalm();
  const [phase, setPhase] = useState<Phase>('closed');
  const [all, setAll] = useState(false); // texto completo (sin animación de escritura)
  const seen = useRef(false);
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const { greeting, paragraphs, signature, envelopeLabel } = content.letter;

  // Palabras con su retraso de aparición (el texto no cambia: solo se reparte)
  const words = useMemo(() => {
    let n = 0;
    return paragraphs.map((p) => p.split(' ').map((w) => ({ w, d: TEXT_START + n++ * WORD_MS })));
  }, [paragraphs]);
  const writeMs = TEXT_START + (words.flat().length + 4) * WORD_MS;

  const show = () => {
    if (phase !== 'closed') return;
    clear();
    onOpened();
    if (calm || seen.current) {
      // siguientes veces (o «reducir movimiento»): carta directa con todo el texto
      setAll(true);
      setPhase('read');
      return;
    }
    seen.current = true;
    setAll(false);
    setPhase('enter');
    for (const [ph, ms] of AT) timers.current.push(window.setTimeout(() => setPhase(ph), ms));
    timers.current.push(window.setTimeout(() => setAll(true), AT[AT.length - 1][1] + writeMs));
  };

  /** Omitir la animación: carta al frente con todo el texto */
  const skip = () => {
    clear();
    setPhase('read');
    setAll(true);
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

  const open = phase !== 'closed';
  const reading = phase === 'read';

  return (
    <>
      <motion.button
        className="envelope"
        onClick={show}
        aria-label={envelopeLabel}
        whileHover={{ y: -6, rotate: -2 }}
        whileTap={{ scale: 0.96 }}
        animate={open ? { rotate: -6, y: -10 } : { rotate: 0, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <img className={open ? undefined : 'envelope__bob'} src="assets/decorations/envelope.webp" alt="" draggable={false} />
        <motion.span className="envelope__glow" animate={open ? { opacity: [0, 1, 0], scale: [0.6, 1.6, 2] } : { opacity: 0 }} transition={{ duration: 0.6 }} />
      </motion.button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              className={`letter-modal letter-modal--${phase}${all ? ' letter-modal--done' : ''}`}
              role="dialog"
              aria-modal="true"
              aria-label={greeting}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
              onClick={() => (reading ? close() : skip())}
            >
              {!all && <EnvelopeScene />}
              <article
                className={`letter${reading ? ' letter--in' : ''}${all ? ' letter--all' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!all) skip();
                }}
              >
                <Corner className="letter__corner--tl" />
                <Corner className="letter__corner--tr" />
                <Corner className="letter__corner--bl" />
                <Corner className="letter__corner--br" />
                <div className="letter__body">
                  <h2 className="letter__greeting">{greeting}</h2>
                  {words.map((ws, i) => (
                    <p key={i}>
                      {ws.map((x, j) => (
                        <Fragment key={j}>
                          <span className="w" style={{ animationDelay: `${x.d}ms` }}>
                            {x.w}
                          </span>{' '}
                        </Fragment>
                      ))}
                    </p>
                  ))}
                  {signature && <p className="letter__sign">{signature}</p>}
                  <WaxSeal className="letter__seal" />
                </div>
                {!all && reading && (
                  <button
                    className="letter__skip"
                    onClick={(e) => {
                      e.stopPropagation();
                      skip();
                    }}
                  >
                    Mostrar todo
                  </button>
                )}
                <button
                  className="letter__close"
                  onClick={(e) => {
                    e.stopPropagation();
                    close();
                  }}
                  aria-label="Cerrar la carta"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </article>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
