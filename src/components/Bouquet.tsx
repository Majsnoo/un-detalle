import { motion, useAnimationControls } from 'framer-motion';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { computeLayout, type Placed } from '../model/layout';
import { useBouquet } from '../model/store';
import { CANVAS } from '../model/types';
import { useCalm } from '../lib/motion';
import { AnimatedImg, tf } from './AnimatedImg';

/*
 * Ramo por capas: cada elemento es una foto recortada (WebP con alfa) colocada en
 * un lienzo lógico de 1000 × 1100. Las posiciones se animan al reorganizarse
 * con la Web Animations API (ver «Animaciones de las piezas» más abajo).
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
const EASE = 'cubic-bezier(0.2, 0.7, 0.3, 1)';

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Variables de la brisa: duración, retraso y amplitud distintos para cada pieza */
/** Parámetros del balanceo de cada pieza (deterministas por clave) */
function swayParams(key: string, kind: Placed['kind']) {
  const h = hash(key);
  const amp = (kind === 'foliage' ? 2.6 : kind === 'ribbon' ? 0.9 : 1.4) + (h % 5) / 10;
  return { amp, dur: 5.5 + (h % 40) / 10, delay: (h % 70) / 10 };
}

/**
 * Balanceo con la Web Animations API y ángulos concretos (lo mueve la tarjeta
 * gráfica). Antes era una animación CSS con variables en los fotogramas, que
 * Chrome calculaba en el hilo principal en cada cuadro.
 */
function startSway(el: HTMLElement | null) {
  if (!el || el.dataset.swaying || typeof el.animate !== 'function') return;
  const amp = Number(el.dataset.amp);
  if (!amp) return;
  el.dataset.swaying = '1';
  el.animate([{ transform: `rotate(${-amp}deg)` }, { transform: `rotate(${amp}deg)` }], {
    duration: Number(el.dataset.dur) * 1000,
    delay: -Number(el.dataset.delay) * 1000,
    iterations: Infinity,
    direction: 'alternate',
    easing: 'ease-in-out',
  });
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
    // rebote de la flor tocada (tarjeta gráfica, sin volver a dibujar con React)
    (e.currentTarget as HTMLElement).querySelector('img')?.animate?.(
      [
        { transform: 'scale(1) rotate(0deg)' },
        { transform: 'scale(1.12) rotate(-5deg)', offset: 0.25 },
        { transform: 'scale(0.97) rotate(4deg)', offset: 0.5 },
        { transform: 'scale(1.02) rotate(-1deg)', offset: 0.75 },
        { transform: 'scale(1) rotate(0deg)' },
      ],
      { duration: 800, easing: 'ease-out' },
    );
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
    if (p.kind === 'wrap-back') return 0.1;
    if (p.kind === 'foliage') return 0.35 + i * 0.03;
    if (p.kind === 'flower') return 0.7 + (i % 30) * 0.07;
    if (p.kind === 'wrap-front') return 1.5;
    if (p.kind === 'ribbon') return 2.0;
    return 2.3;
  };

  /*
   * Animaciones de las piezas con la Web Animations API (las mueve la tarjeta
   * gráfica). Cada pieza se coloca de inmediato en su sitio nuevo y solo se anima
   * el desplazamiento visual desde el sitio anterior (técnica FLIP) con las
   * propiedades translate, scale y rotate. Antes Framer Motion animaba left, top,
   * width y height de todas las flores desde el código en cada cuadro.
   */
  const els = useRef(new Map<string, HTMLDivElement>());
  const refCbs = useRef(new Map<string, (el: HTMLDivElement | null) => void>());
  const pieceRef = (key: string) => {
    let cb = refCbs.current.get(key);
    if (!cb) {
      cb = (el) => {
        if (el) els.current.set(key, el);
        else els.current.delete(key);
      };
      refCbs.current.set(key, cb);
    }
    return cb;
  };
  const prev = useRef(new Map<string, { x: number; y: number; w: number; h: number; rot: number }>());
  const shown = useRef(false);

  // Entrada escalonada del ramo durante la intro
  useLayoutEffect(() => {
    if (!revealed || shown.current) return;
    shown.current = true;
    if (!intro || reduce) return;
    layout.items.forEach((p, i) => {
      const el = els.current.get(p.key);
      if (!el || typeof el.animate !== 'function') return;
      el.animate(
        [
          { offset: 0, opacity: 0, transform: 'translateY(30px) scale(0.6)' },
          { offset: 0.7, opacity: 1, transform: 'translateY(-3px) scale(1.04)' },
          { offset: 1, opacity: 1, transform: 'none' },
        ],
        { duration: 900, delay: revealDelay(p, i) * 1000, easing: EASE, fill: 'backwards' },
      );
    });
    // Solo al pasar a «revelado»
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed]);

  // Reacomodo al poner, quitar o mover flores (FLIP)
  useLayoutEffect(() => {
    const k = (rootRef.current?.offsetWidth || CANVAS.w) / CANVAS.w;
    const canAnimate = revealed && !reduce;
    const hadPrev = prev.current.size > 0;
    for (const p of layout.items) {
      const el = els.current.get(p.key);
      const old = prev.current.get(p.key);
      if (!el || !canAnimate || typeof el.animate !== 'function') continue;
      if (!old) {
        // pieza nueva (flor o detalle añadido): aparece con un pequeño salto
        if (hadPrev && !intro) el.animate([{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE });
        continue;
      }
      if (drag.current?.moved && drag.current.uid === p.uid) continue; // al arrastrar, sigue al dedo sin retraso
      const tx = (old.x + old.w * p.originX - (p.x + p.w * p.originX)) * k;
      const ty = (old.y + old.h * p.originY - (p.y + p.h * p.originY)) * k;
      const sc = old.w / p.w;
      if (Math.abs(tx) < 0.5 && Math.abs(ty) < 0.5 && Math.abs(sc - 1) < 0.003 && Math.abs(old.rot - p.rot) < 0.2) continue;
      // Solo «transform» (siempre lo mueve la tarjeta gráfica). La pieza tiene un
      // giro fijo (rotate: p.rot) que se aplica después; por eso el desplazamiento
      // se expresa en sus ejes girados y se añade la diferencia de giro.
      const r = (-p.rot * Math.PI) / 180;
      const lx = tx * Math.cos(r) - ty * Math.sin(r);
      const ly = tx * Math.sin(r) + ty * Math.cos(r);
      el.animate(
        [{ transform: `translate(${lx.toFixed(2)}px, ${ly.toFixed(2)}px) rotate(${(old.rot - p.rot).toFixed(2)}deg) scale(${sc.toFixed(4)})` }, { transform: 'none' }],
        { duration: 320, easing: EASE },
      );
    }
    prev.current = new Map(layout.items.map((p) => [p.key, { x: p.x, y: p.y, w: p.w, h: p.h, rot: p.rot }]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  return (
    <motion.div className={`bouquet${editing ? ' bouquet--editing' : ''}${lowPower ? ' bouquet--lite' : ''}${revealed ? '' : ' bouquet--hidden'}`} ref={rootRef} animate={sway} style={{ originX: 0.5, originY: 0.95 }} onClick={tapBouquet}>
      <div className="bouquet__shadow" aria-hidden="true" />
      {layout.items.map((p) => {
        const isFlower = p.kind === 'flower';
        const isSel = editing && p.uid === selected;
        const style: CSSProperties = {
          left: pct(p.x, CANVAS.w),
          top: pct(p.y, CANVAS.h),
          width: pct(p.w, CANVAS.w),
          height: pct(p.h, CANVAS.h),
          rotate: `${p.rot}deg`,
          zIndex: p.z,
          transformOrigin: `${p.originX * 100}% ${p.originY * 100}%`,
        };
        const interactive = isFlower || (editing && p.kind === 'deco');
        const swaying = !reduce && (isFlower || p.kind === 'foliage' || p.kind === 'ribbon');
        const sw = swayParams(p.key, p.kind);
        return (
          <div key={p.key} ref={pieceRef(p.key)} className={`piece piece--${p.kind}${isSel ? ' piece--selected' : ''}${p.special ? ' piece--special' : ''}`} style={style}>
            <div
              className="piece__sway"
              ref={swaying ? startSway : undefined}
              data-amp={swaying ? sw.amp : undefined}
              data-dur={swaying ? sw.dur : undefined}
              data-delay={swaying ? sw.delay : undefined}
              onPointerDown={interactive ? (e) => onItemDown(e, p) : undefined}
              onPointerMove={interactive ? onItemMove : undefined}
              onPointerUp={interactive ? onItemUp : undefined}
              onPointerCancel={interactive ? onItemUp : undefined}
              onClick={interactive ? (e) => tapItem(e, p) : undefined}
            >
              {p.svg ? (
                <div className="piece__svg" dangerouslySetInnerHTML={{ __html: p.svg }} />
              ) : (
                <>
                  <img
                    src={p.src}
                    alt=""
                    draggable={false}
                    decoding="async"
                    className="piece__img"
                    // profundidad: las flores de atrás algo más en penumbra y las de delante más vivas (ajuste de color fijo, barato)
                    style={p.tone !== undefined ? { filter: `brightness(${(0.97 + 0.06 * p.tone).toFixed(3)}) saturate(${(1 + 0.06 * p.tone).toFixed(3)})` } : undefined}
                  />
                  {p.key === 'ribbon' && <span className="piece__sheen" aria-hidden="true" style={{ WebkitMaskImage: `url(${p.src})`, maskImage: `url(${p.src})` }} />}
                </>
              )}
            </div>
          </div>
        );
      })}

      {petals.map((pt) => (
        <AnimatedImg
          key={pt.id}
          src={pt.src}
          className="bouquet__petal"
          style={{ left: pct(pt.x, CANVAS.w), top: pct(pt.y, CANVAS.h) }}
          keyframes={[
            { offset: 0, transform: tf(0, 0, 0), opacity: 0 },
            { offset: 0.15, transform: tf(pt.drift * 0.1, 40, pt.rot * 0.15), opacity: 1 },
            { offset: 0.5, transform: tf(pt.drift * 0.4, 160, pt.rot * 0.5), opacity: 1 },
            { offset: 1, transform: tf(pt.drift, 420, pt.rot), opacity: 0 },
          ]}
          options={{ duration: 7000, easing: 'ease-in' }}
          onDone={() => remove(pt.id)}
        />
      ))}

    </motion.div>
  );
});
