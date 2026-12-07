import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useCalm } from '../lib/motion';
import { rand } from '../lib/perf';

/*
 * Animaciones de fondo, siempre detrás del contenido y sin capturar toques:
 * luces desenfocadas que flotan, destellos que titilan y una lluvia de
 * estrellas fugaces.
 * Solo se animan transform y opacity (baratos para la GPU). En equipos
 * modestos hay menos piezas (ver useCalm para «reducir movimiento»).
 */

const ORB_TINTS = ['255, 250, 242', '255, 214, 226', '255, 228, 208', '246, 222, 255'];

type Vars = CSSProperties & Record<`--${string}`, string>;

function makeScene(lowPower: boolean) {
  const k = lowPower ? 0.45 : 1;
  const orbs = Array.from({ length: Math.round(11 * k) }, (_, i) => ({
    i,
    style: {
      left: `${rand(-6, 96)}%`,
      top: `${rand(-6, 92)}%`,
      width: `${rand(70, 210)}px`,
      animationDuration: `${rand(16, 30)}s`,
      animationDelay: `${-rand(0, 30)}s`,
      '--tint': ORB_TINTS[i % ORB_TINTS.length],
      '--dx': `${rand(-90, 90)}px`,
      '--dy': `${rand(-110, 60)}px`,
      '--o': `${rand(0.5, 0.9)}`,
    } as Vars,
  }));
  const sparks = Array.from({ length: Math.round(30 * k) }, (_, i) => ({
    i,
    style: { left: `${rand(2, 98)}%`, top: `${rand(2, 96)}%`, width: `${rand(14, 30)}px` } as Vars,
    dur: rand(3.2, 6.5),
    delay: -rand(0, 7),
  }));
  // Lluvia de estrellas fugaces: todas caen en la misma dirección (como una
  // lluvia real con su radiante), cada una a su ritmo para que no se note el ciclo.
  const shoots = Array.from({ length: Math.round(16 * k) }, (_, i) => ({
    i,
    style: { top: `${rand(-12, 48)}%`, left: `${rand(18, 112)}%`, width: `${rand(170, 320)}px` } as Vars,
    ang: rand(146, 158),
    dur: rand(5.5, 11),
    delay: i * 0.7 + rand(0, 1),
    dist: rand(600, 1000),
  }));
  return { orbs, sparks, shoots };
}

type Scene = ReturnType<typeof makeScene>;

/**
 * Arranca las animaciones con la Web Animations API y valores concretos por
 * elemento: así las mueve la tarjeta gráfica. (Con variables CSS dentro de los
 * fotogramas, o con scale(0), Chrome las animaba en el hilo principal y la página
 * recalculaba estilos decenas de veces por segundo.)
 */
function animateScene(root: HTMLElement, scene: Scene) {
  const all: Animation[] = [];
  const loop = { iterations: Infinity } as const;
  const q = (sel: string) => [...root.querySelectorAll<HTMLElement>(sel)];
  q('.ambient__spark').forEach((el, i) => {
    const d = scene.sparks[i];
    all.push(
      el.animate(
        [
          { offset: 0, transform: 'scale(0.01) rotate(0deg)', opacity: 0 },
          { offset: 0.45, transform: 'scale(1) rotate(45deg)', opacity: 0.95 },
          { offset: 0.62, transform: 'scale(0.7) rotate(65deg)', opacity: 0.6 },
          { offset: 1, transform: 'scale(0.01) rotate(90deg)', opacity: 0 },
        ],
        { ...loop, duration: d.dur * 1000, delay: d.delay * 1000, easing: 'ease-in-out' },
      ),
    );
  });
  q('.ambient__shoot').forEach((el, i) => {
    const d = scene.shoots[i];
    const at = (x: number, sx: number) => `rotate(${d.ang}deg) translateX(${x}px) scaleX(${sx})`;
    all.push(
      el.animate(
        [
          { offset: 0, transform: at(0, 0.2), opacity: 0 },
          { offset: 0.015, opacity: 1 },
          { offset: 0.09, transform: at(d.dist * 0.75, 1), opacity: 1 },
          { offset: 0.13, transform: at(d.dist, 0.6), opacity: 0 },
          { offset: 1, transform: at(d.dist, 0.6), opacity: 0 },
        ],
        { ...loop, duration: d.dur * 1000, delay: d.delay * 1000, easing: 'linear', fill: 'both' },
      ),
    );
  });
  return () => all.forEach((a) => a.cancel());
}

export const Ambient = memo(function Ambient({ lowPower }: { lowPower: boolean }) {
  const reduce = useCalm();
  const [scene] = useState(() => makeScene(lowPower));
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduce || !ref.current || typeof ref.current.animate !== 'function') return;
    return animateScene(ref.current, scene);
  }, [reduce, scene]);
  if (reduce) return null;
  return (
    <div className="ambient" aria-hidden="true" ref={ref}>
      {scene.orbs.map((o) => (
        <span key={`o${o.i}`} className="ambient__orb" style={o.style} />
      ))}
      {scene.sparks.map((s) => (
        <span key={`s${s.i}`} className="ambient__spark" style={s.style} />
      ))}
      {scene.shoots.map((s) => (
        <span key={`f${s.i}`} className="ambient__shoot" style={s.style} />
      ))}
    </div>
  );
});

/** Halo de luz que respira y gira despacio detrás del ramo */
export function BouquetHalo() {
  return (
    <div className="halo" aria-hidden="true">
      <div className="halo__rays" />
      <div className="halo__glow" />
    </div>
  );
}
