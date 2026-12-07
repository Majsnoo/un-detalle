import { AnimatePresence, motion } from 'framer-motion';
import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { content } from '../config/content';
import { asset, COLORS, DECOS, RIBBONS, SPECIES, SPECIES_BY_ID, WRAPS, type ColorId, type SpeciesId } from '../data/catalog';
import { MAX_FLOWERS, useBouquet } from '../model/store';
import { wrapThumb } from '../lib/wrapArt';

const WRAP_OPTIONS = WRAPS.map((w) => ({ ...w, src: wrapThumb(w.id) }));
const RIBBON_OPTIONS = RIBBONS.map((r) => ({ id: r.id, name: r.name, src: asset(r.asset).path }));

type Tab = 'flores' | 'papel' | 'lazo' | 'detalles';
const TABS: { id: Tab; label: string }[] = [
  { id: 'flores', label: 'Flores' },
  { id: 'papel', label: 'Envoltorio' },
  { id: 'lazo', label: 'Lazo' },
  { id: 'detalles', label: 'Detalles' },
];

interface Props {
  onClose: () => void;
  onExport: () => Promise<void>;
  onAdded: () => void;
  /** «He terminado mi ramo ♡»: muestra la sorpresa final */
  onFinish: () => void;
}

/* Iconos de trazo fino (UI, no elementos del ramo) */
const Icon = {
  undo: <path d="M9 7L4 12l5 5M4 12h10a6 6 0 010 12" transform="translate(0 -3)" />,
  redo: <path d="M15 7l5 5-5 5M20 12H10a6 6 0 000 12" transform="translate(0 -3)" />,
  shuffle: <path d="M4 7h3c5 0 5 10 10 10h3M17 14l3 3-3 3M4 17h3c1.5 0 2.5-1 3.3-2.2M13.7 9.2C14.5 8 15.5 7 17 7h3M17 4l3 3-3 3" />,
  reset: <path d="M4 12a8 8 0 108-8 8.5 8.5 0 00-6 2.5L4 8M4 3v5h5" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />,
  load: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  image: <path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01" />,
  minus: <path d="M6 12h12" />,
  plus: <path d="M12 6v12M6 12h12" />,
  trash: <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />,
  center: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M12 9a3 3 0 110 6 3 3 0 010-6z" />,
};

function I({ d, label }: { d: ReactNode; label?: string }) {
  return (
    <svg viewBox="0 0 24 24" className="ico" aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label}>
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {d}
      </g>
    </svg>
  );
}

function ToolButton({ onClick, disabled, label, short, icon }: { onClick: () => void; disabled?: boolean; label: string; short?: string; icon: ReactNode }) {
  return (
    <button className="tool" onClick={onClick} disabled={disabled} title={label} aria-label={label}>
      <I d={icon} />
      <span className="tool__label">{short ?? label}</span>
    </button>
  );
}

/** Memorizada: al poner o quitar flores solo se redibuja la tarjeta que cambia */
const SpeciesCard = memo(function SpeciesCard({ id }: { id: SpeciesId }) {
  const sp = SPECIES_BY_ID.get(id)!;
  const [color, setColor] = useState<ColorId>(sp.variants[0].color);
  const count = useBouquet((s) => s.comp.flowers.filter((f) => f.species === id).length);
  const atMax = useBouquet((s) => s.comp.flowers.length >= MAX_FLOWERS);
  const addFlower = useBouquet((s) => s.addFlower);
  const removeLastOf = useBouquet((s) => s.removeLastOf);
  const v = sp.variants.find((x) => x.color === color) ?? sp.variants[0];

  return (
    <div className="species">
      <div className="species__thumb">
        <img key={v.asset} className="species__img" src={asset(v.asset).path} alt="" />
      </div>
      <div className="species__info">
        <span className="species__name">{sp.name}</span>
        <div className="swatches" role="radiogroup" aria-label={`Color de ${sp.name}`}>
          {sp.variants.map((x) => (
            <button
              key={x.color}
              role="radio"
              aria-checked={x.color === color}
              className={`swatch${x.color === color ? ' swatch--on' : ''}`}
              style={{ background: COLORS[x.color].swatch }}
              title={COLORS[x.color].label}
              aria-label={COLORS[x.color].label}
              onClick={() => setColor(x.color)}
            />
          ))}
          <span className="swatches__label">{COLORS[v.color].label}</span>
        </div>
      </div>
      <div className="stepper" aria-label={`Cantidad de ${sp.name}`}>
        <button onClick={() => removeLastOf(id)} disabled={count === 0} aria-label={`Quitar ${sp.name}`}>
          <I d={Icon.minus} />
        </button>
        <span aria-live="polite">{count}</span>
        <button onClick={() => addFlower(id, v.color)} disabled={atMax} aria-label={`Añadir ${sp.name} ${COLORS[v.color].label}`}>
          <I d={Icon.plus} />
        </button>
      </div>
    </div>
  );
});

function Inspector() {
  const selected = useBouquet((s) => s.selected);
  const f = useBouquet((s) => s.comp.flowers.find((x) => x.uid === s.selected));
  const updateFlower = useBouquet((s) => s.updateFlower);
  const checkpoint = useBouquet((s) => s.checkpoint);
  const removeFlower = useBouquet((s) => s.removeFlower);
  const select = useBouquet((s) => s.select);
  if (!selected || !f) {
    return <p className="inspector inspector--empty">Toca una flor del ramo para moverla, cambiar su tamaño o girarla. También puedes arrastrarla.</p>;
  }
  const sp = SPECIES_BY_ID.get(f.species)!;
  return (
    <div className="inspector">
      <div className="inspector__head">
        <span>
          {sp.name.replace(/s$/, '')} · {COLORS[f.color].label}
        </span>
        <button className="link" onClick={() => select(null)}>
          Deseleccionar
        </button>
      </div>
      <label className="slider">
        <span>Tamaño</span>
        <input type="range" min={0.6} max={1.6} step={0.01} value={f.scale} onPointerDown={checkpoint} onKeyDown={checkpoint} onChange={(e) => updateFlower(f.uid, { scale: +e.target.value }, false)} />
        <output>{Math.round(f.scale * 100)}%</output>
      </label>
      <label className="slider">
        <span>Giro</span>
        <input type="range" min={-45} max={45} step={1} value={f.rot} onPointerDown={checkpoint} onKeyDown={checkpoint} onChange={(e) => updateFlower(f.uid, { rot: +e.target.value }, false)} />
        <output>{f.rot}°</output>
      </label>
      <div className="inspector__actions">
        <button className="chip" onClick={() => updateFlower(f.uid, { dx: 0, dy: 0, scale: 1, rot: 0 })}>
          <I d={Icon.center} /> Recolocar
        </button>
        <button className="chip chip--danger" onClick={() => removeFlower(f.uid)}>
          <I d={Icon.trash} /> Quitar esta flor
        </button>
      </div>
    </div>
  );
}

function OptionGrid({ items, value, onPick }: { items: { id: string; name: string; src: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <div className="options">
      {items.map((o) => (
        <button key={o.id} className={`option${o.id === value ? ' option--on' : ''}`} onClick={() => onPick(o.id)} aria-pressed={o.id === value}>
          <span className="option__thumb">
            <img src={o.src} alt="" />
          </span>
          <span className="option__name">{o.name}</span>
        </button>
      ))}
    </div>
  );
}

export function Configurator({ onClose, onExport, onAdded, onFinish }: Props) {
  const [tab, setTab] = useState<Tab>('flores');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const s = useBouquet();
  const count = s.comp.flowers.length;
  const decoOn = useMemo(() => new Set(s.comp.decos.map((d) => d.id)), [s.comp.decos]);

  // Atajos: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (e.key.toLowerCase() === 'y') {
        e.preventDefault();
        s.redo();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [s]);

  // Avisar al padre cuando crece el ramo (sorpresa de ramo completo)
  const [prevCount, setPrevCount] = useState(count);
  useEffect(() => {
    if (count > prevCount) onAdded();
    setPrevCount(count);
  }, [count, prevCount, onAdded]);

  const flash = (text: string) => {
    setNote(text);
    window.setTimeout(() => setNote(null), 2200);
  };

  const exportPng = async () => {
    setBusy(true);
    try {
      await onExport();
      flash('Imagen descargada ♡');
    } catch {
      flash('No se pudo exportar la imagen');
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.aside
      className="studio"
      aria-label="Floristería: personaliza tu ramo"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 140, damping: 22 }}
    >
      <header className="studio__head">
        <div>
          <p className="studio__eyebrow">Floristería</p>
          <h2 className="studio__title">Personaliza tu ramo</h2>
        </div>
        <span className="studio__count">
          {count} / {MAX_FLOWERS} flores
        </span>
      </header>

      <div className="toolbar" role="toolbar" aria-label="Herramientas">
        <ToolButton label="Deshacer" icon={Icon.undo} onClick={s.undo} disabled={!s.past.length} />
        <ToolButton label="Rehacer" icon={Icon.redo} onClick={s.redo} disabled={!s.future.length} />
        <ToolButton label="Aleatorio" icon={Icon.shuffle} onClick={s.randomize} />
        <ToolButton label="Original" icon={Icon.reset} onClick={s.reset} />
        <ToolButton label="Guardar favorito" short="Favorito" icon={Icon.heart} onClick={() => (s.saveFavorite(), flash('Guardado como favorito'))} />
        <ToolButton label="Cargar favorito" short="Cargar" icon={Icon.load} onClick={s.loadFavorite} disabled={!s.hasFavorite} />
        <ToolButton label={busy ? 'Exportando…' : 'Exportar PNG'} short="PNG" icon={Icon.image} onClick={exportPng} disabled={busy} />
      </div>
      <AnimatePresence>
        {note && (
          <motion.p className="studio__note" role="status" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {note}
          </motion.p>
        )}
      </AnimatePresence>

      <nav className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab${tab === t.id ? ' tab--on' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
            {/* subrayado con CSS: con layoutId, Framer medía toda la página en cada cambio */}
            <span className="tab__line" aria-hidden="true" />
          </button>
        ))}
      </nav>

      <div className="studio__body">
        {tab === 'flores' && (
          <>
            <Inspector />
            <div className="species-list">
              {SPECIES.map((sp) => (
                <SpeciesCard key={sp.id} id={sp.id} />
              ))}
            </div>
          </>
        )}
        {tab === 'papel' && <OptionGrid items={WRAP_OPTIONS} value={s.comp.wrap} onPick={s.setWrap} />}
        {tab === 'lazo' && <OptionGrid items={RIBBON_OPTIONS} value={s.comp.ribbon} onPick={s.setRibbon} />}
        {tab === 'detalles' && (
          <>
            <div className="options">
              {DECOS.map((d) => (
                <button key={d.id} className={`option${decoOn.has(d.id) ? ' option--on' : ''}`} onClick={() => s.toggleDeco(d.id)} aria-pressed={decoOn.has(d.id)}>
                  <span className="option__thumb">
                    <img src={asset(d.asset).path} alt="" />
                  </span>
                  <span className="option__name">{d.name}</span>
                </button>
              ))}
            </div>
            <p className="studio__hint">Toca para añadir o quitar. Puedes arrastrar los detalles sobre el ramo.</p>
          </>
        )}
      </div>

      <footer className="studio__foot">
        <button className="studio__finish" onClick={onFinish}>
          {content.finale.button}
        </button>
        <button className="btn btn--primary" onClick={onClose}>
          {content.buttons.done}
        </button>
      </footer>
    </motion.aside>
  );
}
