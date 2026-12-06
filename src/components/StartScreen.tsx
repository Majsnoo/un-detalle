import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { useState, type PointerEvent } from 'react';
import { content } from '../config/content';

/**
 * Pantalla de inicio: título y un botón de «cristal líquido».
 * El cristal se logra con desenfoque + saturación del fondo (backdrop-filter),
 * bordes con brillo especular, un reflejo que sigue al puntero y un rebote
 * elástico al presionar.
 */
export function StartScreen({ onStart }: { onStart: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const mx = useMotionValue(50);
  const my = useMotionValue(30);
  const sx = useSpring(mx, { stiffness: 220, damping: 22 });
  const sy = useSpring(my, { stiffness: 220, damping: 22 });
  const glare = useMotionTemplate`radial-gradient(circle at ${sx}% ${sy}%, rgba(255,255,255,0.75), rgba(255,255,255,0) 55%)`;

  const track = (e: PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 100);
    my.set(((e.clientY - r.top) / r.height) * 100);
  };

  const go = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(onStart, 650);
  };

  return (
    <motion.section
      className="start"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.06, filter: 'blur(14px)', transition: { duration: 0.9, ease: [0.4, 0, 0.2, 1] } }}
    >
      <motion.p className="start__eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 1 }}>
        ♡
      </motion.p>
      <motion.h1 className="start__title" initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.45, duration: 1.4, ease: [0.2, 0.7, 0.3, 1] }}>
        {content.start.title}
      </motion.h1>

      <motion.div className="start__btn-wrap" initial={{ opacity: 0, y: 24, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 1.1, type: 'spring', stiffness: 120, damping: 14 }}>
        <motion.button
          className={`glass${leaving ? ' glass--go' : ''}`}
          onClick={go}
          onPointerMove={track}
          onPointerLeave={() => (mx.set(50), my.set(30))}
          whileHover={{ scale: 1.045 }}
          whileTap={{ scale: 0.94, scaleY: 0.9 }}
          animate={leaving ? { scale: [1, 0.92, 1.12], opacity: [1, 1, 0] } : { y: [0, -5, 0] }}
          transition={leaving ? { duration: 0.65, ease: 'easeInOut' } : { y: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }, scale: { type: 'spring', stiffness: 400, damping: 14 } }}
        >
          <span className="glass__refract" aria-hidden="true" />
          <motion.span className="glass__glare" style={{ background: glare }} aria-hidden="true" />
          <span className="glass__rim" aria-hidden="true" />
          <span className="glass__label">{content.start.button}</span>
        </motion.button>
        {leaving && <motion.span className="glass__ripple" aria-hidden="true" initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 14, opacity: 0 }} transition={{ duration: 1, ease: 'easeOut' }} />}
      </motion.div>
    </motion.section>
  );
}
