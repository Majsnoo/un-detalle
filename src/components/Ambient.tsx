import { memo, useState, type CSSProperties } from 'react';
import { useCalm } from '../lib/motion';
import { rand } from '../lib/perf';

/*
 * Animaciones de fondo, siempre detrás del contenido y sin capturar toques:
 * luces desenfocadas que flotan, destellos que titilan, corazones que suben
 * y una lluvia de estrellas fugaces.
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
  const sparks = Array.from({ length: Math.round(22 * k) }, (_, i) => ({
    i,
    style: {
      left: `${rand(2, 98)}%`,
      top: `${rand(2, 96)}%`,
      width: `${rand(14, 30)}px`,
      animationDuration: `${rand(3.2, 6.5)}s`,
      animationDelay: `${-rand(0, 7)}s`,
    } as Vars,
  }));
  const hearts = Array.from({ length: Math.round(8 * k) }, (_, i) => ({
    i,
    style: {
      left: `${rand(3, 95)}%`,
      width: `${rand(14, 30)}px`,
      animationDuration: `${rand(17, 28)}s`,
      animationDelay: `${-rand(0, 28)}s`,
      '--sway': `${rand(18, 46)}px`,
      '--o': `${rand(0.35, 0.65)}`,
    } as Vars,
  }));
  // Lluvia de estrellas fugaces: todas caen en la misma dirección (como una
  // lluvia real con su radiante), cada una a su ritmo para que no se note el ciclo.
  const shoots = Array.from({ length: Math.round(12 * k) }, (_, i) => ({
    i,
    style: {
      top: `${rand(-12, 48)}%`,
      left: `${rand(18, 112)}%`,
      width: `${rand(170, 320)}px`,
      rotate: `${rand(146, 158)}deg`,
      animationDuration: `${rand(5.5, 11)}s`,
      animationDelay: `${(i * 0.85 + rand(0, 1)).toFixed(2)}s`,
      '--dist': `${rand(600, 1000)}px`,
    } as Vars,
  }));
  return { orbs, sparks, hearts, shoots };
}

export const Ambient = memo(function Ambient({ lowPower }: { lowPower: boolean }) {
  const reduce = useCalm();
  const [scene] = useState(() => makeScene(lowPower));
  if (reduce) return null;
  return (
    <div className="ambient" aria-hidden="true">
      {scene.orbs.map((o) => (
        <span key={`o${o.i}`} className="ambient__orb" style={o.style} />
      ))}
      {scene.sparks.map((s) => (
        <span key={`s${s.i}`} className="ambient__spark" style={s.style} />
      ))}
      {scene.hearts.map((h) => (
        <span key={`h${h.i}`} className="ambient__heart" style={h.style}>
          <span className="ambient__heart-in" />
        </span>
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
