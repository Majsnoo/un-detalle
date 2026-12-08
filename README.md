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
- Ramo: flores fotográficas con un contorno fino y cálido, sombra de contacto y profundidad (las de atrás algo en penumbra); papel de envoltorio vectorial con grano de papel real (textura en multiplicar), pliegues naturales, luz principal arriba a la izquierda, sombra hacia el cuello, ribete champán, sombra del borde sobre las flores y del lazo sobre el papel; cono con las puntas abiertas (forma de tulipán), solapa cruzada, borde enrollado y cola larga, con etiqueta rosa; lazo de satén con brillo y un destello lento. Las flores de la parte baja se acomodan para que ningún pétalo asome por los lados del cono; el eucalipto es opcional (Detalles → Eucalipto) y solo asoma por arriba.
- Rendimiento: lo que se mueve en cada cuadro solo usa `transform` y `opacity` (Web Animations API o CSS con valores concretos), y el reacomodo de flores usa FLIP. Los efectos estáticos vienen horneados: el contorno tipo sticker de las flores (`tools/bake_sticker.py`, incluido en `npm run assets`), el fondo desenfocado (`python -I tools/bake_effects.py`) y las texturas y luces del paquete de mejoras (`python -I tools/bake_refinement.py`). No se usan `backdrop-filter` ni filtros animados.
- Iluminación cinematográfica: resplandor cálido y difuso (champán) detrás del ramo que respira despacio, un núcleo de luz que se desplaza levemente, sombra de contacto bajo el ramo y viñeteado suave (sin rayos blancos).
- Fondo animado (`src/components/Ambient.tsx`): bokeh pequeño y desenfocado en tres profundidades, destellos delicados, pétalos que flotan despacio en tres profundidades (los cercanos desenfocados) y una lluvia de estrellas fugaces. Solo anima `transform` y `opacity`; en equipos modestos hay menos piezas. Se ve siempre, aunque el sistema tenga «reducir movimiento» (en Windows, «Efectos de animación» apagado); para respetar ese ajuste, pon `respectReducedMotion: true` en `src/config/content.ts`.
- Brisa (cada pieza oscila con su propio ritmo), pétalos que se desprenden, parallax con el cursor, luz que varía.
- Al tocar el ramo: balanceo, corazones, pétalos y destellos. Al tocar una flor: la flor reacciona (sin mensajes emergentes).
- Floristería: 9 especies con sus variantes reales de color, cantidades, selección, arrastre, tamaño, giro, deshacer y rehacer (también Ctrl+Z y Ctrl+Y), aleatorio, original, favorito y exportación PNG (1000 × 1100).
- 9 envoltorios (blanco esmerilado por defecto), 6 lazos y 8 decoraciones.
- Carta: la primera vez se abre una escena de papelería (sobre de papel rosado, sello de cera en forma de corazón que se quiebra, solapa que se abre, hoja que sale y pasa al frente) y el texto aparece palabra por palabra; «Mostrar todo» o tocar la carta lo completa al instante, y las siguientes veces sale directa. Papel marfil con grano, borde doble champán, adornos en las esquinas y un sello al final. El mensaje no cambia y no hay firma inventada.
- Sorpresa final: en la floristería, «He terminado mi ramo ♡» oculta los controles, centra el ramo, atenúa el fondo, lanza una lluvia delicada de pétalos y muestra el mensaje final, con «Enviar ramo», «Guardar recuerdo» (PNG) y «Seguir personalizando» (sin perder cambios).
- Cartita (`src/components/Note.tsx`): invita a personalizar el ramo y enviarlo. En computadora se ve abierta a la izquierda del ramo; en el teléfono es una notita doblada («Léeme ♡») que se abre al tocarla. «Enviar ramo» abre el menú de compartir del dispositivo con la foto del ramo (PNG de 1000 × 1100, preparada de antemano porque Safari solo abre el menú justo al tocar); si el navegador no sabe compartir imágenes, la descarga.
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
