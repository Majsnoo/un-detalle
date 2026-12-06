import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { memo, useEffect } from 'react';
import { useCalm } from '../lib/motion';

/** Puntero normalizado (-1..1) compartido por las capas con parallax */
export function usePointer() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const reduce = useCalm();
  useEffect(() => {
    if (reduce) return;
    const move = (e: PointerEvent) => {
      x.set((e.clientX / window.innerWidth) * 2 - 1);
      y.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [x, y, reduce]);
  return { x: useSpring(x, { stiffness: 30, damping: 16 }), y: useSpring(y, { stiffness: 30, damping: 16 }) };
}

export function useParallax(p: { x: MotionValue<number>; y: MotionValue<number> }, depth: number) {
  return { x: useTransform(p.x, (v) => v * depth), y: useTransform(p.y, (v) => v * depth * 0.6) };
}

/*
 * Fondo: la foto del jardín (148 × 225 px) se usa a propósito muy desenfocada,
 * como profundidad de campo; el bokeh real va encima con fusión de pantalla.
 */
export const Background = memo(function Background({ pointer, dim }: { pointer: ReturnType<typeof usePointer>; dim: number }) {
  const far = useParallax(pointer, -14);
  const mid = useParallax(pointer, -26);
  return (
    <div className="bg" aria-hidden="true">
      <motion.div className="bg__photo" style={far} />
      <motion.div className="bg__bokeh" style={mid} />
      <div className="bg__light" />
      <div className="bg__veil" />
      <motion.div className="bg__dim" initial={{ opacity: 0.35 }} animate={{ opacity: dim }} transition={{ duration: 1.6, ease: 'easeInOut' }} />
    </div>
  );
});
