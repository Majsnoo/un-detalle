import { motion } from 'framer-motion';
import { AnimatedImg, tf } from './AnimatedImg';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { HEART_SPRITES, PETAL_SPRITES, SPARKLE_SPRITES, nid, pick, rand } from '../lib/perf';

export interface EffectsHandle {
  /** Corazones, destellos y pétalos que se elevan desde un punto */
  burst: (x: number, y: number, strength?: number) => void;
  /** Lluvia de pétalos a pantalla completa */
  petalRain: (amount?: number) => void;
  /** Mariposa que cruza la pantalla */
  butterfly: () => void;
  /** Estrella que aparece sobre un punto */
  star: (x: number, y: number) => void;
}

type P = { id: number; src: string; x: number; y: number; size: number; dx: number; dy: number; rot: number; dur: number; delay: number; kind: 'rise' | 'spark' | 'fall' };
type Fly = { id: number; fromLeft: boolean; top: number; src: string };

/** Fotogramas concretos de cada partícula (los mismos recorridos que antes) */
function particleFrames(p: P): Keyframe[] {
  const { dx, dy, rot } = p;
  if (p.kind === 'fall')
    return [
      { offset: 0, transform: tf(0, 0, 0, 0.4), opacity: 0 },
      { offset: 0.1, transform: tf(dx * 0.1, dy * 0.1, rot * 0.1, 0.9), opacity: 1 },
      { offset: 0.5, transform: tf(dx * 0.5, dy * 0.5, rot * 0.5, 1), opacity: 1 },
      { offset: 1, transform: tf(dx, dy, rot, 1), opacity: 0.8 },
    ];
  if (p.kind === 'spark')
    return [
      { offset: 0, transform: tf(0, 0, 0, 0.4), opacity: 0 },
      { offset: 0.5, transform: tf(dx * 0.5, dy * 0.5, rot * 0.5, 1.2), opacity: 1 },
      { offset: 1, transform: tf(dx, dy, rot, 0.2), opacity: 0 },
    ];
  return [
    { offset: 0, transform: tf(0, 0, 0, 0.4), opacity: 0 },
    { offset: 0.33, transform: tf(dx * 0.33, dy * 0.4, rot * 0.33, 0.85), opacity: 1 },
    { offset: 0.66, transform: tf(dx * 0.66, dy * 0.75, rot * 0.66, 1), opacity: 1 },
    { offset: 1, transform: tf(dx, dy, rot, 0.9), opacity: 0 },
  ];
}

export const Effects = forwardRef<EffectsHandle, { lowPower: boolean }>(function Effects({ lowPower }, ref) {
  const [parts, setParts] = useState<P[]>([]);
  const [flies, setFlies] = useState<Fly[]>([]);
  const [stars, setStars] = useState<{ id: number; x: number; y: number }[]>([]);
  const k = lowPower ? 0.5 : 1;

  const burst = useCallback(
    (x: number, y: number, strength = 1) => {
      const fresh: P[] = [];
      const hearts = Math.round(7 * strength * k);
      for (let i = 0; i < hearts; i++) {
        const a = rand(-Math.PI * 0.9, -Math.PI * 0.1);
        fresh.push({ id: nid(), kind: 'rise', src: pick(HEART_SPRITES), x, y, size: rand(18, 34), dx: Math.cos(a) * rand(40, 130), dy: -rand(120, 260), rot: rand(-25, 25), dur: rand(1.6, 2.4), delay: rand(0, 0.25) });
      }
      for (let i = 0; i < Math.round(5 * strength * k); i++) {
        fresh.push({ id: nid(), kind: 'rise', src: pick(PETAL_SPRITES), x, y, size: rand(16, 30), dx: rand(-140, 140), dy: -rand(90, 200), rot: rand(-220, 220), dur: rand(1.8, 2.6), delay: rand(0, 0.2) });
      }
      for (let i = 0; i < Math.round(6 * strength * k); i++) {
        const a = rand(0, Math.PI * 2);
        fresh.push({ id: nid(), kind: 'spark', src: pick(SPARKLE_SPRITES), x, y, size: rand(14, 26), dx: Math.cos(a) * rand(40, 110), dy: Math.sin(a) * rand(40, 110), rot: rand(0, 90), dur: rand(0.8, 1.3), delay: rand(0, 0.15) });
      }
      setParts((p) => [...p, ...fresh]);
    },
    [k],
  );

  const petalRain = useCallback(
    (amount = 42) => {
      const w = window.innerWidth;
      const fresh: P[] = Array.from({ length: Math.round(amount * k) }, () => ({
        id: nid(),
        kind: 'fall' as const,
        src: pick(PETAL_SPRITES),
        x: rand(-40, w + 40),
        y: -60,
        size: rand(18, 38),
        dx: rand(-160, 160),
        dy: window.innerHeight + 120,
        rot: rand(-400, 400),
        dur: rand(4.5, 7.5),
        delay: rand(0, 3),
      }));
      setParts((p) => [...p, ...fresh]);
    },
    [k],
  );

  const butterfly = useCallback(() => {
    setFlies((f) => [...f, { id: nid(), fromLeft: Math.random() < 0.5, top: rand(15, 55), src: pick(['assets/decorations/butterfly-pink.webp', 'assets/decorations/butterfly-gold.webp']) }]);
  }, []);

  const star = useCallback((x: number, y: number) => setStars((s) => [...s, { id: nid(), x, y }]), []);

  useImperativeHandle(ref, () => ({ burst, petalRain, butterfly, star }), [burst, petalRain, butterfly, star]);

  const drop = (id: number) => setParts((p) => p.filter((x) => x.id !== id));

  return (
    <div className="fx" aria-hidden="true">
      {parts.map((p) => (
        <AnimatedImg
          key={p.id}
          src={p.src}
          className="fx__p"
          style={{ left: p.x - p.size / 2, top: p.y - p.size / 2, width: p.size }}
          keyframes={particleFrames(p)}
          options={{ duration: p.dur * 1000, delay: p.delay * 1000, easing: p.kind === 'fall' ? 'linear' : 'ease-out' }}
          onDone={() => drop(p.id)}
        />
      ))}

      {flies.map((f) => (
        <motion.img
          key={f.id}
          src={f.src}
          alt=""
          className="fx__butterfly"
          style={{ top: `${f.top}%`, scaleX: f.fromLeft ? 1 : -1 }}
          initial={{ left: f.fromLeft ? '-8%' : '104%', y: 0, opacity: 0 }}
          animate={{ left: f.fromLeft ? '104%' : '-8%', y: [0, -60, 30, -40, 10], opacity: [0, 1, 1, 1, 0] }}
          transition={{ duration: 12, ease: 'linear', y: { duration: 12, ease: 'easeInOut' } }}
          onAnimationComplete={() => setFlies((all) => all.filter((x) => x.id !== f.id))}
        />
      ))}

      {stars.map((s) => (
        <motion.img
          key={s.id}
          src="assets/particles/sparkles-3.webp"
          alt=""
          className="fx__star"
          style={{ left: s.x - 40, top: s.y - 40 }}
          initial={{ opacity: 0, scale: 0.2, rotate: -30 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.2, 1.6, 1.3, 0.8], rotate: 25 }}
          transition={{ duration: 3.2, ease: 'easeOut' }}
          onAnimationComplete={() => setStars((all) => all.filter((x) => x.id !== s.id))}
        />
      ))}
    </div>
  );
});

/**
 * Pétalos que flotan despacio por la pantalla en tres profundidades (lejos:
 * pequeños y tenues; cerca: grandes, desenfocados y algo más rápidos), con un
 * vaivén suave y un leve giro en 3D. Web Animations API con valores concretos.
 */
export function DriftingPetals({ count }: { count: number }) {
  const [petals] = useState(() =>
    Array.from({ length: count }, (_, i) => {
      const depth = i % 5 === 4 ? 2 : i % 2; // 0 lejos · 1 medio · 2 cerca
      const n = 1 + (i % 9);
      return {
        i,
        depth,
        src: depth === 2 ? `assets/particles/petals-${n}-soft.webp` : PETAL_SPRITES[n - 1],
        top: rand(-8, 62),
        size: depth === 0 ? rand(10, 14) : depth === 1 ? rand(16, 22) : rand(30, 38),
        o: depth === 0 ? 0.45 : depth === 1 ? 0.75 : 0.55,
        dur: depth === 0 ? rand(40, 52) : depth === 1 ? rand(30, 40) : rand(22, 28),
        delay: -rand(0, 40),
        fall: rand(0.22, 0.45),
        sway: rand(26, 54),
        spin: rand(140, 300) * (i % 2 ? 1 : -1),
        flip: rand(50, 110),
      };
    }),
  );
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof root.animate !== 'function') return;
    const W = window.innerWidth * 1.15 + 80;
    const H = window.innerHeight;
    const anims = [...root.querySelectorAll<HTMLImageElement>('.drift__p')].map((el, k) => {
      const p = petals[k];
      const at = (t: number) => {
        const x = W * t;
        const y = H * p.fall * t + Math.sin(t * Math.PI * 3) * p.sway;
        return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(p.spin * t).toFixed(1)}deg) rotateX(${(Math.sin(t * Math.PI * 4) * p.flip).toFixed(1)}deg)`;
      };
      const frames = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ offset: t, transform: at(t), opacity: t === 0 || t === 1 ? 0 : p.o }));
      frames[1] = { ...frames[1], opacity: p.o };
      return el.animate(frames, { duration: p.dur * 1000, delay: p.delay * 1000, iterations: Infinity, easing: 'linear' });
    });
    return () => anims.forEach((a) => a.cancel());
  }, [petals]);
  return (
    <div className="drift" aria-hidden="true" ref={ref}>
      {petals.map((p) => (
        <img key={p.i} src={p.src} alt="" className={`drift__p drift__p--d${p.depth}`} style={{ top: `${p.top}%`, width: p.size }} />
      ))}
    </div>
  );
}
