import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ambient, BouquetHalo } from './components/Ambient';
import { Background, useParallax, usePointer } from './components/Background';
import { Bouquet } from './components/Bouquet';
import { Configurator } from './components/Configurator';
import { DriftingPetals, Effects, type EffectsHandle } from './components/Effects';
import { Envelope } from './components/Letter';
import { Note, SendButton } from './components/Note';
import { StartScreen } from './components/StartScreen';
import { content } from './config/content';
import type { Placed } from './model/layout';
import { useBouquet } from './model/store';
import { downloadBlob, renderBouquetPng } from './lib/exportPng';
import { useCalm } from './lib/motion';
import { isLowPower } from './lib/perf';
import { preloadBouquet } from './lib/preload';

type Stage = 'start' | 'title' | 'bloom' | 'ready';

export default function App() {
  const reduce = useCalm();
  const lowPower = useMemo(isLowPower, []);
  const [stage, setStage] = useState<Stage>('start');
  const [editing, setEditing] = useState(false);
  /** Sorpresa final: el ramo terminado, centrado, con un mensaje */
  const [finale, setFinale] = useState(false);
  const effects = useRef<EffectsHandle>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const touched = useRef(new Set<string>());
  const surprises = useRef({ butterfly: false, complete: false });
  const timers = useRef<number[]>([]);
  const pointer = usePointer();
  const bouquetParallax = useParallax(pointer, 8);

  /* ----------------------- Secuencia de presentación ----------------------- */
  const finishIntro = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStage('ready');
  }, []);

  /** Tras el botón de inicio: título → el ramo se arma → destellos → controles */
  const begin = useCallback(() => {
    if (reduce) return setStage('ready');
    const t = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    setStage('title');
    t(700, () => setStage('bloom'));
    t(2900, () => {
      const r = stageRef.current?.getBoundingClientRect();
      if (r) effects.current?.burst(r.left + r.width / 2, r.top + r.height * 0.35, 0.8);
    });
    t(3600, finishIntro);
  }, [finishIntro, reduce]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Mientras se ve la pantalla de inicio, deja listas las imágenes del ramo
  useEffect(() => {
    const t = window.setTimeout(() => preloadBouquet(useBouquet.getState().comp), 300);
    return () => clearTimeout(t);
  }, []);

  const revealed = stage === 'bloom' || stage === 'ready';
  const ready = stage === 'ready';

  /* --------------------------- Interacción --------------------------- */
  const onBouquetTap = useCallback((x: number, y: number) => effects.current?.burst(x, y, 1), []);

  const onFlowerTap = useCallback(
    (p: Placed, _index: number, x: number, y: number) => {
      effects.current?.burst(x, y, 0.6);
      if (p.uid) touched.current.add(p.uid);
      if (!surprises.current.butterfly && touched.current.size >= content.surprises.butterflyAfterTouches) {
        surprises.current.butterfly = true;
        effects.current?.butterfly();
      }
    },
    [],
  );

  const onFlowerAdded = useCallback(() => {
    const n = useBouquet.getState().comp.flowers.length;
    if (!surprises.current.complete && n >= content.surprises.completeBouquetAt) {
      surprises.current.complete = true;
      const r = stageRef.current?.getBoundingClientRect();
      if (r) effects.current?.star(r.left + r.width / 2, r.top + r.height * 0.12);
    }
  }, []);

  const closeStudio = () => {
    setEditing(false);
    useBouquet.getState().select(null);
  };

  const exportPng = async () => {
    const blob = await renderBouquetPng(useBouquet.getState().comp, 1);
    downloadBlob(blob, 'mi-ramo.png');
  };

  /** «He terminado mi ramo ♡»: oculta la floristería, centra el ramo, atenúa el fondo y deja un mensaje */
  const finish = () => {
    setEditing(false);
    useBouquet.getState().select(null);
    setFinale(true);
    window.setTimeout(() => effects.current?.petalRain(20), 500);
  };
  /** Volver a la floristería sin perder nada (la composición vive en el almacén) */
  const backToStudio = () => {
    setFinale(false);
    setEditing(true);
  };
  useEffect(() => {
    if (!finale) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setFinale(false);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [finale]);


  return (
    <>
      <Background pointer={pointer} dim={stage === 'start' ? 0.3 : stage === 'title' ? 0.4 : finale ? 0.42 : 0.2} />
      <Ambient lowPower={lowPower} />
      {!lowPower && <DriftingPetals count={reduce ? 0 : 10} />}

      <AnimatePresence>{stage === 'start' && <StartScreen key="start" onStart={begin} />}</AnimatePresence>

      {stage !== 'start' && (
      // sin fundido de toda la página (obligaba a redibujarla entera en cada cuadro): cada parte entra por su cuenta
      <div className={`app${editing ? ' app--editing' : ''}${finale ? ' app--finale' : ''}`}>
        <header className="hero">
          <h1 className="hero__title">{content.title}</h1>
        </header>

        <main className="scene">
          <motion.div className="scene__bouquet" ref={stageRef} style={editing ? undefined : bouquetParallax}>
            <BouquetHalo />
            <Bouquet editing={editing} revealed={revealed} intro={!ready} lowPower={lowPower} onBouquetTap={onBouquetTap} onFlowerTap={onFlowerTap} />
          </motion.div>

          {ready && !editing && !finale && (
            <motion.div className="scene__envelope" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4, duration: 0.9 }}>
              <Envelope onOpened={() => effects.current?.petalRain(26)} />
            </motion.div>
          )}

          {ready && !editing && !finale && <Note />}

          <AnimatePresence>
            {editing && <Configurator key="studio" onClose={closeStudio} onExport={exportPng} onAdded={onFlowerAdded} onFinish={finish} />}
          </AnimatePresence>
        </main>

        <AnimatePresence>
          {finale && (
            <motion.section
              key="finale"
              className="finale"
              aria-live="polite"
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              <p className="finale__title">{content.finale.title}</p>
              <p className="finale__msg">{content.finale.message}</p>
              <div className="finale__actions">
                {/* la foto se prepara cuando ya pasó lo más fuerte de la lluvia de pétalos */}
                <SendButton className="btn btn--primary" prepareAfter={1800} />
                <button className="btn btn--ghost" onClick={() => void exportPng()}>
                  {content.finale.save}
                </button>
                <button className="btn btn--ghost" onClick={backToStudio}>
                  {content.finale.back}
                </button>
              </div>
            </motion.section>
          )}
          {ready && !editing && !finale && (
            <motion.nav className="controls" aria-label="Acciones" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16, transition: { duration: 0.18 } }} transition={{ duration: 0.8 }}>
              <p className="controls__hint">{content.tapHint}</p>
              <button className="btn btn--primary" onClick={() => setEditing(true)}>
                {content.buttons.customize}
              </button>
              <button className="btn btn--ghost" onClick={() => effects.current?.petalRain()}>
                {content.buttons.petals}
              </button>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
      )}

      <AnimatePresence>
        {(stage === 'title' || stage === 'bloom') && (
          <motion.button className="skip" onClick={finishIntro} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.6 }}>
            {content.skipIntro}
          </motion.button>
        )}
      </AnimatePresence>

      <Effects ref={effects} lowPower={lowPower} />

      {/* detrás de la página (z-index 1 < .app): la floristería y la carta lo tapan */}
      <footer className="copyright">{content.copyright}</footer>
    </>
  );
}
