import { useEffect, useRef, useState } from 'react';
import { content } from '../config/content';
import { useBouquet } from '../model/store';
import { prepareBouquetFile, readyBouquetFile, sendBouquet } from '../lib/share';

type SendState = 'idle' | 'preparing' | 'again' | 'saved';

/**
 * «Enviar ramo»: abre el menú de compartir del teléfono con la foto del ramo ya
 * dibujada. La prepara `prepareAfter` ms después de aparecer, cuando ya terminó
 * la animación de entrada (así no le quita fluidez).
 */
export function SendButton({ className, prepareAfter = 600 }: { className: string; prepareAfter?: number }) {
  const [state, setState] = useState<SendState>('idle');
  const busy = useRef(false);
  const timer = useRef(0);

  useEffect(() => {
    const t = window.setTimeout(() => void prepareBouquetFile(useBouquet.getState().comp).catch(() => {}), prepareAfter);
    return () => {
      clearTimeout(t);
      clearTimeout(timer.current);
    };
  }, [prepareAfter]);

  const send = async () => {
    if (busy.current) return;
    busy.current = true;
    const comp = useBouquet.getState().comp;
    if (!readyBouquetFile(comp)) setState('preparing');
    try {
      const r = await sendBouquet(comp, state === 'again');
      setState(r === 'retry' ? 'again' : r === 'saved' ? 'saved' : 'idle');
      if (r === 'saved') timer.current = window.setTimeout(() => setState('idle'), 3500);
    } catch {
      setState('idle');
    } finally {
      busy.current = false;
    }
  };

  const label = state === 'idle' ? content.note.button : content.note[state];
  return (
    <button type="button" className={className} onClick={() => void send()} aria-busy={state === 'preparing'}>
      {label}
    </button>
  );
}

/** Ancho de la cartita abierta junto al ramo (0 = no cabe: se muestra doblada) */
function cardWidth() {
  const W = window.innerWidth;
  const H = window.innerHeight;
  if (W <= 900) return 0;
  // mismo cálculo que .scene__bouquet en styles.css
  const bouquet = Math.max(280, Math.min(0.92 * W, (H - 230) / 1.1, 720));
  const free = (W - 32 - bouquet) / 2;
  return free >= 236 ? Math.round(Math.min(250, free - 40)) : 0;
}

function NoteCard() {
  return (
    <>
      <span className="note__tape" aria-hidden="true" />
      <p className="note__text">{content.note.text}</p>
      <SendButton className="note__send" />
    </>
  );
}

/**
 * Cartita en una esquina. En pantallas anchas se ve abierta a la izquierda del
 * ramo (el sobre está a la derecha); si no cabe, es una notita doblada en la
 * esquina de abajo que se abre al tocarla.
 */
export function Note() {
  const [width, setWidth] = useState(cardWidth);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onResize = () => setWidth(cardWidth());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  if (width) {
    return (
      <aside className="note note--card" style={{ width }} aria-label="Cartita">
        <NoteCard />
      </aside>
    );
  }

  return (
    <>
      <button type="button" className="note note--folded" onClick={() => setOpen(true)} aria-expanded={open} aria-label="Abrir la cartita">
        <span className="note__paper">
          <span className="note__tape" aria-hidden="true" />
          <span className="note__label">{content.note.folded}</span>
        </span>
      </button>
      {open && (
        <>
          <div className="note__scrim" onClick={() => setOpen(false)} />
          <aside className="note__pop" role="dialog" aria-label="Cartita">
            <button type="button" className="note__close" onClick={() => setOpen(false)} aria-label="Cerrar la cartita">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
            <NoteCard />
          </aside>
        </>
      )}
    </>
  );
}
