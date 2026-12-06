import { create } from 'zustand';
import { DECOS, SPECIES, type ColorId, type DecoId, type SpeciesId } from '../data/catalog';
import { flower, originalComposition, uid } from './defaults';
import type { Composition, FlowerItem } from './types';

/* ------------------------ Persistencia (localStorage) ------------------------ */

const KEY_CURRENT = 'ramo:v1:current';
const KEY_FAVORITE = 'ramo:v1:favorite';
export const MAX_FLOWERS = 30;
const HISTORY_LIMIT = 80;

function read(key: string): Composition | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const c = JSON.parse(raw) as Composition;
    return isValid(c) ? c : null;
  } catch {
    return null;
  }
}

function write(key: string, c: Composition) {
  try {
    localStorage.setItem(key, JSON.stringify(c));
  } catch {
    /* almacenamiento no disponible (modo privado): la experiencia sigue funcionando */
  }
}

const SPECIES_IDS = new Set(SPECIES.map((s) => s.id));
const DECO_IDS = new Set(DECOS.map((d) => d.id));

/** Valida datos guardados para no romper la página con un formato antiguo */
export function isValid(c: unknown): c is Composition {
  if (!c || typeof c !== 'object') return false;
  const x = c as Composition;
  return (
    Array.isArray(x.flowers) &&
    Array.isArray(x.decos) &&
    typeof x.wrap === 'string' &&
    typeof x.ribbon === 'string' &&
    x.flowers.length <= MAX_FLOWERS &&
    x.flowers.every((f) => f && SPECIES_IDS.has(f.species) && typeof f.uid === 'string' && [f.dx, f.dy, f.scale, f.rot].every(Number.isFinite)) &&
    x.decos.every((d) => d && DECO_IDS.has(d.id))
  );
}

/* --------------------------------- Store --------------------------------- */

interface State {
  comp: Composition;
  past: Composition[];
  future: Composition[];
  selected: string | null;
  hasFavorite: boolean;
  /** Aplica un cambio. history=false para cambios continuos (arrastre/deslizador) */
  commit: (fn: (c: Composition) => Composition, history?: boolean) => void;
  /** Guarda en el historial el estado previo a un gesto continuo */
  checkpoint: () => void;
  undo: () => void;
  redo: () => void;
  select: (uid: string | null) => void;
  addFlower: (species: SpeciesId, color: ColorId) => boolean;
  removeFlower: (uid: string) => void;
  removeLastOf: (species: SpeciesId) => void;
  updateFlower: (uid: string, patch: Partial<FlowerItem>, history?: boolean) => void;
  setWrap: (id: string) => void;
  setRibbon: (id: string) => void;
  toggleDeco: (id: DecoId) => void;
  moveDeco: (uid: string, dx: number, dy: number) => void;
  reset: () => void;
  randomize: () => void;
  saveFavorite: () => void;
  loadFavorite: () => void;
}

const clone = (c: Composition): Composition => JSON.parse(JSON.stringify(c));
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

export const useBouquet = create<State>((set, get) => ({
  comp: read(KEY_CURRENT) ?? originalComposition(),
  past: [],
  future: [],
  selected: null,
  hasFavorite: read(KEY_FAVORITE) !== null,

  commit: (fn, history = true) => {
    const prev = get().comp;
    const next = fn(clone(prev));
    set((s) => ({
      comp: next,
      past: history ? [...s.past, prev].slice(-HISTORY_LIMIT) : s.past,
      future: history ? [] : s.future,
    }));
    write(KEY_CURRENT, next);
  },

  checkpoint: () => set((s) => ({ past: [...s.past, clone(s.comp)].slice(-HISTORY_LIMIT), future: [] })),

  undo: () => {
    const { past, comp, future } = get();
    if (!past.length) return;
    const prev = past[past.length - 1];
    set({ comp: prev, past: past.slice(0, -1), future: [comp, ...future], selected: null });
    write(KEY_CURRENT, prev);
  },

  redo: () => {
    const { past, comp, future } = get();
    if (!future.length) return;
    const next = future[0];
    set({ comp: next, past: [...past, comp], future: future.slice(1), selected: null });
    write(KEY_CURRENT, next);
  },

  select: (selected) => set({ selected }),

  addFlower: (species, color) => {
    if (get().comp.flowers.length >= MAX_FLOWERS) return false;
    const f = flower(species, color);
    get().commit((c) => ({ ...c, flowers: [...c.flowers, f] }));
    set({ selected: f.uid });
    return true;
  },

  removeFlower: (id) => {
    get().commit((c) => ({ ...c, flowers: c.flowers.filter((f) => f.uid !== id) }));
    if (get().selected === id) set({ selected: null });
  },

  removeLastOf: (species) => {
    const list = get().comp.flowers;
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].species === species) return get().removeFlower(list[i].uid);
    }
  },

  updateFlower: (id, patch, history = true) => get().commit((c) => ({ ...c, flowers: c.flowers.map((f) => (f.uid === id ? { ...f, ...patch } : f)) }), history),

  setWrap: (wrap) => get().comp.wrap !== wrap && get().commit((c) => ({ ...c, wrap })),
  setRibbon: (ribbon) => get().comp.ribbon !== ribbon && get().commit((c) => ({ ...c, ribbon })),

  toggleDeco: (id) =>
    get().commit((c) => ({
      ...c,
      decos: c.decos.some((d) => d.id === id) ? c.decos.filter((d) => d.id !== id) : [...c.decos, { uid: uid('d'), id, dx: 0, dy: 0 }],
    })),

  moveDeco: (id, dx, dy) => get().commit((c) => ({ ...c, decos: c.decos.map((d) => (d.uid === id ? { ...d, dx, dy } : d)) }), false),

  reset: () => {
    get().commit(() => originalComposition());
    set({ selected: null });
  },

  randomize: () => {
    const focal = pick(SPECIES.filter((s) => s.centrality >= 0.5));
    const second = pick(SPECIES.filter((s) => s.id !== focal.id && s.centrality >= 0.3));
    const filler = pick(SPECIES.filter((s) => s.centrality <= 0.1));
    const flowers: FlowerItem[] = [];
    const add = (sp: (typeof SPECIES)[number], n: number) => {
      const v = pick(sp.variants);
      for (let i = 0; i < n; i++) flowers.push(flower(sp.id, Math.random() < 0.75 ? v.color : pick(sp.variants).color));
    };
    add(focal, 4 + Math.floor(Math.random() * 3));
    add(second, 2 + Math.floor(Math.random() * 3));
    add(filler, 2 + Math.floor(Math.random() * 2));
    const decos = DECOS.filter(() => Math.random() < 0.3).map((d) => ({ uid: uid('d'), id: d.id, dx: 0, dy: 0 }));
    get().commit(() => ({
      flowers,
      decos,
      wrap: pick(['pink', 'white', 'cream', 'kraft', 'transparent', 'pink-transparent', 'lavender', 'black']),
      ribbon: pick(['pink', 'white', 'red', 'gold', 'lace', 'double-pink']),
    }));
    set({ selected: null });
  },

  saveFavorite: () => {
    write(KEY_FAVORITE, get().comp);
    set({ hasFavorite: read(KEY_FAVORITE) !== null });
  },

  loadFavorite: () => {
    const fav = read(KEY_FAVORITE);
    if (fav) {
      get().commit(() => fav);
      set({ selected: null });
    }
  },
}));
