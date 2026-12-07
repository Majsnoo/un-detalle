import { memo, useEffect, useRef, type CSSProperties } from 'react';

/**
 * Imagen animada con la Web Animations API (element.animate) y valores concretos
 * de transform y opacity: el navegador la mueve en la tarjeta gráfica, sin tocar
 * React ni recalcular estilos en cada cuadro (Framer Motion animaba estas
 * partículas desde el hilo principal y la página daba tirones).
 */
export const AnimatedImg = memo(function AnimatedImg({
  src,
  className,
  style,
  keyframes,
  options,
  onDone,
}: {
  src: string;
  className: string;
  style: CSSProperties;
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
  onDone?: () => void;
}) {
  const ref = useRef<HTMLImageElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== 'function') {
      done.current?.();
      return;
    }
    const a = el.animate(keyframes, { fill: 'both', ...options });
    a.onfinish = () => done.current?.();
    return () => a.cancel();
    // Las partículas no cambian después de nacer: se anima una sola vez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <img ref={ref} src={src} alt="" draggable={false} className={className} style={style} />;
});

/** transform con traslación, giro y escala en una sola cadena */
export const tf = (x: number, y: number, rot = 0, s = 1) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${s})`;
