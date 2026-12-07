# Un pequeño regalo para ti ♡ — ramo digital

Experiencia web romántica centrada en un ramo de flores por capas, personalizable.

```bash
npm install
npm run dev        # desarrollo
npm test           # pruebas del algoritmo de composición
npm run build      # versión estática en dist/ (se puede subir a cualquier hosting)
```

## Qué incluye
- Pantalla de inicio «Un pequeñito regalo para ti» con un botón de cristal líquido («Da click aquí») que lleva al ramo con una animación (se puede omitir).
- Ramo en estilo digital: flores fotográficas con contorno blanco tipo sticker y brillo suave, papel de envoltorio vectorial estilo esmerilado: cono con las puntas abiertas (forma de tulipán), solapa cruzada, borde enrollado y cola larga, con etiqueta rosa (nítido a cualquier tamaño), lazo y detalles. Las flores de la parte baja se acomodan para que ningún pétalo asome por los lados del cono; el eucalipto es opcional (Detalles → Eucalipto) y solo asoma por arriba.
- Rendimiento: lo que se mueve en cada cuadro solo usa `transform` y `opacity` (Web Animations API o CSS con valores concretos), y el reacomodo de flores usa FLIP. Los efectos estáticos vienen horneados: el contorno tipo sticker de las flores (`tools/bake_sticker.py`, incluido en `npm run assets`), y el fondo desenfocado y los rayos del halo (`python -I tools/bake_effects.py`). No se usan `backdrop-filter` ni filtros animados.
- Fondo animado (`src/components/Ambient.tsx`): luces tipo bokeh que flotan, destellos que titilan, corazones que suben, una lluvia de estrellas fugaces y un halo de rayos que gira despacio detrás del ramo. Solo anima `transform` y `opacity`; en equipos modestos hay menos piezas. Se ve siempre, aunque el sistema tenga «reducir movimiento» (en Windows, «Efectos de animación» apagado); para respetar ese ajuste, pon `respectReducedMotion: true` en `src/config/content.ts`.
- Brisa (cada pieza oscila con su propio ritmo), pétalos que se desprenden, parallax con el cursor, luz que varía.
- Al tocar el ramo: balanceo, corazones, pétalos y destellos. Al tocar una flor: la flor reacciona (sin mensajes emergentes).
- Floristería: 9 especies con sus variantes reales de color, cantidades, selección, arrastre, tamaño, giro, deshacer y rehacer (también Ctrl+Z y Ctrl+Y), aleatorio, original, favorito y exportación PNG (1000 × 1100).
- 9 envoltorios (blanco esmerilado por defecto), 6 lazos y 8 decoraciones.
- Carta en sobre con sello.
- Sorpresas: mariposa tras tocar 5 flores y estrella al llegar a 15 flores (sin notas ni tarjetas que aparezcan junto al ramo).
- Responsive: probado en 360 × 640, 390 × 844, 768 × 1024 y 1440 × 900.
- Guardado automático en `localStorage`. Respeta «reducir movimiento» y reduce efectos en equipos modestos.

## Dónde editar
- **Textos** (título, frase, mensajes, carta, firma): `src/config/content.ts`
- **Catálogo** (especies, colores, envoltorios, lazos, decoraciones): `src/data/catalog.ts`
- **Composición automática**: `src/model/layout.ts`
- **Manifiesto de recursos** (generado con medidas reales): `src/data/assets.generated.ts`

## Recursos
Ver [RECURSOS.md](RECURSOS.md): procedencia, limpieza aplicada y lista exacta de lo que falta.
