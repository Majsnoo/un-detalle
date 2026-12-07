import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useCalm } from '../lib/motion';
import { rand } from '../lib/perf';

/*
 * Animaciones de fondo, siempre detrás del contenido y sin capturar toques:
 * bokeh pequeño y desenfocado en tres profundidades, destellos delicados que
 * titilan y una lluvia de estrellas fugaces.
 * Solo se animan transform y opacity (baratos para la GPU). En equipos
 * modestos hay menos piezas (ver useCalm para «reducir movimiento»).
 */

type Vars = CSSProperties & Record<`--${string}`, string>;

function makeScene(lowPower: boolean) {
  const k = lowPower ? 0.45 : 1;
  // Bokeh pequeño y desenfocado en tres profundidades (lejos: diminuto y tenue;
  // cerca: algo mayor, más difuso y transparente). Antes eran aros grandes.
  const LAYERS = [
    { n: 14, size: [5, 11], o: [0.35, 0.6], dur: [30, 44], drift: 26 },
    { n: 11, size: [13, 26], o: [0.35, 0.58], dur: [22, 32], drift: 40 },
    { n: 6, size: [30, 52], o: [0.16, 0.28], dur: [16, 24], drift: 60 },
  ];
  const motes = LAYERS.flatMap((L, depth) =>
    Array.from({ length: Math.round(L.n * k) }, (_, j) => ({
      i: depth * 100 + j,
      style: { left: `${rand(2, 96)}%`, top: `${rand(4, 94)}%`, width: `${rand(L.size[0], L.size[1])}px` } as Vars,
      o: rand(L.o[0], L.o[1]),
      dur: rand(L.dur[0], L.dur[1]),
      delay: -rand(0, 30),
      dx: rand(-L.drift, L.drift),
      dy: rand(-L.drift * 1.4, -L.drift * 0.3),
    })),
  );
  const sparks = Array.from({ length: Math.round(30 * k) }, (_, i) => ({
    i,
    style: { left: `${rand(2, 98)}%`, top: `${rand(2, 96)}%`, width: `${rand(8, 16)}px` } as Vars,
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
  return { motes, sparks, shoots };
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
  q('.ambient__mote').forEach((el, i) => {
    const d = scene.motes[i];
    all.push(
      el.animate(
        [
          { offset: 0, transform: 'translate(0px, 0px) scale(0.9)', opacity: d.o * 0.35 },
          { offset: 0.5, transform: `translate(${(d.dx / 2).toFixed(1)}px, ${(d.dy / 2).toFixed(1)}px) scale(1)`, opacity: d.o },
          { offset: 1, transform: `translate(${d.dx.toFixed(1)}px, ${d.dy.toFixed(1)}px) scale(1.06)`, opacity: d.o * 0.35 },
        ],
        { ...loop, duration: d.dur * 1000, delay: d.delay * 1000, direction: 'alternate', easing: 'ease-in-out' },
      ),
    );
  });
  q('.ambient__spark').forEach((el, i) => {
    const d = scene.sparks[i];
    all.push(
      el.animate(
        [
          { offset: 0, transform: 'scale(0.01) rotate(0deg)', opacity: 0 },
          { offset: 0.45, transform: 'scale(1) rotate(45deg)', opacity: 0.75 },
          { offset: 0.62, transform: 'scale(0.7) rotate(65deg)', opacity: 0.45 },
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
      {scene.motes.map((m) => (
        <span key={`m${m.i}`} className="ambient__mote" style={m.style} />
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

/**
 * Iluminación ambiental detrás del ramo: un resplandor cálido y difuso (del
 * paquete de mejoras) que respira despacio y un núcleo champán detrás de las
 * flores que se desplaza levemente. Sustituye a los rayos blancos.
 */
export function BouquetHalo() {
  return (
    <div className="halo" aria-hidden="true">
      <div className="halo__glow" />
      <div className="halo__core" />
    </div>
  );
}
