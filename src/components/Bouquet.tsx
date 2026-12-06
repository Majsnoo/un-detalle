import { motion, useAnimationControls, type MotionStyle } from 'framer-motion';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { computeLayout, type Placed } from '../model/layout';
import { useBouquet } from '../model/store';
import { CANVAS } from '../model/types';
import { useCalm } from '../lib/motion';

/*
 * Ramo por capas: cada elemento es una foto recortada (WebP con alfa) colocada en
 * un lienzo lógico de 1000 × 1100. Las posiciones se animan al reorganizarse.
 */

export interface BouquetHandle {
  /** Coordenadas de pantalla de un punto del lienzo */
  toScreen: (x: number, y: number) => { x: number; y: number };
}

interface Props {
  editing: boolean;
  /** Clic en el ramo (no en una flor): punto en pantalla */
  onBouquetTap: (x: number, y: number) => void;
  /** Clic en una flor */
  onFlowerTap: (p: Placed, index: number, x: number, y: number) => void;
  /** Revelado progresivo durante la intro (0 = oculto, 1 = completo) */
  revealed: boolean;
  /** Durante la intro las piezas aparecen escalonadas; después, al instante */
  intro: boolean;
  lowPower: boolean;
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Variables de la brisa: duración, retraso y amplitud distintos para cada pieza */
function swayVars(key: string, kind: Placed['kind']): CSSProperties {
  const h = hash(key);
  const amp = kind === 'foliage' ? 2.6 : kind === 'ribbon' ? 0.9 : 1.4;
  return {
    ['--sway-dur' as string]: `${5.5 + (h % 40) / 10}s`,
    ['--sway-delay' as string]: `-${(h % 70) / 10}s`,
    ['--sway-amp' as string]: `${amp + (h % 5) / 10}deg`,
  };
}

/** Pétalos que se desprenden de vez en cuando */
function useFallingPetals(items: Placed[], enabled: boolean) {
  const [petals, setPetals] = useState<{ id: number; x: number; y: number; src: string; drift: number; rot: number }[]>([]);
  const flowers = useMemo(() => items.filter((i) => i.kind === 'flower'), [items]);
  useEffect(() => {
    if (!enabled || !flowers.length) return;
    let id = 0;
    let t: number;
    const tick = () => {
      const f = flowers[Math.floor(Math.random() * flowers.length)];
      setPetals((p) => [
        ...p.slice(-4),
        { id: ++id, x: f.x + f.w * f.originX, y: f.y + f.h * 0.35, src: `assets/particles/petals-${1 + Math.floor(Math.random() * 9)}.webp`, drift: (Math.random() - 0.5) * 220, rot: (Math.random() - 0.5) * 540 },
      ]);
      t = window.setTimeout(tick, 5000 + Math.random() * 6000);
    };
    t = window.setTimeout(tick, 3500);
    return () => clearTimeout(t);
  }, [flowers, enabled]);
  const remove = useCallback((pid: number) => setPetals((p) => p.filter((x) => x.id !== pid)), []);
  return { petals, remove };
}

export const Bouquet = memo(function Bouquet({ editing, onBouquetTap, onFlowerTap, revealed, intro, lowPower }: Props) {
  const comp = useBouquet((s) => s.comp);
  const selected = useBouquet((s) => s.selected);
  const select = useBouquet((s) => s.select);
  const updateFlower = useBouquet((s) => s.updateFlower);
  const checkpoint = useBouquet((s) => s.checkpoint);
  const moveDeco = useBouquet((s) => s.moveDeco);
  const reduce = useCalm();
  const sway = useAnimationControls();
  const rootRef = useRef<HTMLDivElement>(null);
  const [pops, setPops] = useState<Record<string, number>>({});
  const drag = useRef<{ uid: string; kind: 'flower' | 'deco'; sx: number; sy: number; dx0: number; dy0: number; moved: boolean } | null>(null);

  const layout = useMemo(() => computeLayout(comp), [comp]);
  const { petals, remove } = useFallingPetals(layout.items, revealed && !reduce && !lowPower);

  /** Convierte un desplazamiento en píxeles de pantalla a unidades del lienzo */
  const unitsPerPx = () => {
    const r = rootRef.current?.getBoundingClientRect();
    return r ? CANVAS.w / r.width : 1;
  };

  const flowerIndex = useCallback((uid: string) => comp.flowers.findIndex((f) => f.uid === uid), [comp.flowers]);

  const onItemDown = (e: RPointerEvent, p: Placed) => {
    if (!editing || !p.uid || (p.kind !== 'flower' && p.kind !== 'deco')) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    let dx0 = 0;
    let dy0 = 0;
    if (p.kind === 'flower') {
      const f = comp.flowers.find((x) => x.uid === p.uid);
      dx0 = f?.dx ?? 0;
      dy0 = f?.dy ?? 0;
      select(p.uid);
    } else {
      const d = comp.decos.find((x) => x.uid === p.uid);
      dx0 = d?.dx ?? 0;
      dy0 = d?.dy ?? 0;
    }
    drag.current = { uid: p.uid, kind: p.kind, sx: e.clientX, sy: e.clientY, dx0, dy0, moved: false };
  };

  const onItemMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const k = unitsPerPx();
    const mx = (e.clientX - d.sx) * k;
    const my = (e.clientY - d.sy) * k;
    if (!d.moved && Math.hypot(mx, my) < 6) return;
    if (!d.moved) {
      checkpoint();
      d.moved = true;
    }
    const nx = Math.max(-420, Math.min(420, d.dx0 + mx));
    const ny = Math.max(-520, Math.min(520, d.dy0 + my));
    if (d.kind === 'flower') updateFlower(d.uid, { dx: nx, dy: ny }, false);
    else moveDeco(d.uid, nx, ny);
  };

  const onItemUp = () => {
    drag.current = null;
  };

  const tapItem = (e: React.MouseEvent, p: Placed) => {
    if (editing) {
      e.stopPropagation();
      return;
    }
    if (p.kind !== 'flower' || !p.uid) return;
    e.stopPropagation();
    setPops((s) => ({ ...s, [p.uid!]: (s[p.uid!] ?? 0) + 1 }));
    onFlowerTap(p, flowerIndex(p.uid), e.clientX, e.clientY);
  };

  const tapBouquet = (e: React.MouseEvent) => {
    if (editing) {
      select(null);
      return;
    }
    if (!reduce) void sway.start({ rotate: [0, -1.8, 1.3, -0.6, 0], y: [0, -6, 0], transition: { duration: 1.1, ease: 'easeInOut' } });
    onBouquetTap(e.clientX, e.clientY);
  };

  // Al revelar, las piezas aparecen escalonadas según su capa
  const revealDelay = (p: Placed, i: number) => {
    if (!intro) return 0;
    if (p.kind === 'wrap-back') return 0.1;
    if (p.kind === 'foliage') return 0.35 + i * 0.03;
    if (p.kind === 'flower') return 0.7 + (i % 30) * 0.07;
    if (p.kind === 'wrap-front') return 1.5;
    if (p.kind === 'ribbon') return 2.0;
    return 2.3;
  };

  return (
    <motion.div className={`bouquet${editing ? ' bouquet--editing' : ''}${lowPower ? ' bouquet--lite' : ''}`} ref={rootRef} animate={sway} style={{ originX: 0.5, originY: 0.95 }} onClick={tapBouquet}>
      <div className="bouquet__shadow" aria-hidden="true" />
      {layout.items.map((p, i) => {
        const isFlower = p.kind === 'flower';
        const isSel = editing && p.uid === selected;
        const style: CSSProperties = { zIndex: p.z, transformOrigin: `${p.originX * 100}% ${p.originY * 100}%` };
        const interactive = isFlower || (editing && p.kind === 'deco');
        return (
          <motion.div
            key={p.key}
            className={`piece piece--${p.kind}${isSel ? ' piece--selected' : ''}${p.special ? ' piece--special' : ''}`}
            style={style as MotionStyle}
            initial={{ left: pct(p.x, CANVAS.w), top: pct(p.y, CANVAS.h), width: pct(p.w, CANVAS.w), height: pct(p.h, CANVAS.h), rotate: p.rot, opacity: 0, scale: 0.6, y: 30 }}
            animate={
              revealed
                ? { left: pct(p.x, CANVAS.w), top: pct(p.y, CANVAS.h), width: pct(p.w, CANVAS.w), height: pct(p.h, CANVAS.h), rotate: p.rot, opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.6, y: 30 }
            }
            transition={{
              default: { type: 'spring', stiffness: 90, damping: 17 },
              opacity: { duration: 0.8, delay: revealed ? revealDelay(p, i) : 0 },
              scale: { type: 'spring', stiffness: 80, damping: 13, delay: revealed ? revealDelay(p, i) : 0 },
              y: { type: 'spring', stiffness: 80, damping: 15, delay: revealed ? revealDelay(p, i) : 0 },
            }}
          >
            <div
              className={`piece__sway${isFlower || p.kind === 'foliage' || p.kind === 'ribbon' ? ' sway' : ''}`}
              style={swayVars(p.key, p.kind)}
              onPointerDown={interactive ? (e) => onItemDown(e, p) : undefined}
              onPointerMove={interactive ? onItemMove : undefined}
              onPointerUp={interactive ? onItemUp : undefined}
              onPointerCancel={interactive ? onItemUp : undefined}
              onClick={interactive ? (e) => tapItem(e, p) : undefined}
            >
              <motion.img
                key={pops[p.uid ?? ''] ?? 0}
                src={p.src}
                alt=""
                draggable={false}
                decoding="async"
                className="piece__img"
                initial={false}
                animate={pops[p.uid ?? ''] ? { scale: [1, 1.12, 0.97, 1.02, 1], rotate: [0, -5, 4, -1, 0] } : undefined}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </motion.div>
        );
      })}

      {petals.map((pt) => (
        <motion.img
          key={pt.id}
          src={pt.src}
          alt=""
          className="bouquet__petal"
          style={{ left: pct(pt.x, CANVAS.w), top: pct(pt.y, CANVAS.h) }}
          initial={{ opacity: 0, x: 0, y: 0, rotate: 0 }}
          animate={{ opacity: [0, 1, 1, 0], x: [0, pt.drift * 0.4, pt.drift], y: [0, 160, 420], rotate: pt.rot }}
          transition={{ duration: 7, ease: 'easeIn' }}
          onAnimationComplete={() => remove(pt.id)}
        />
      ))}

    </motion.div>
  );
});
