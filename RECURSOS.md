# Recursos gráficos

## Procedencia
Todos los recursos vienen de `recursos_ramo.zip`, que aportó el usuario. Según su propio README, son
**recursos preliminares generados por IA y recortados de una lámina** (`reference.png`, 1536 × 1024).
No son modelos 3D. No se usaron recursos externos ni URLs de terceros.

## Procesado (reproducible)
`tools/process_assets.py` (Python + Pillow + NumPy):
1. Elimina la neblina rosa del fondo de la lámina (alfa ≤ 34).
2. Borra las líneas de los marcos de la lámina (filas o columnas casi completas a ≤ 8 px del borde).
3. Descarta trozos de elementos vecinos (componentes pequeños que tocan el borde).
4. Recorta y exporta a **WebP con alfa, sin reescalar** (no se inventa detalle).
5. Separa las hojas de partículas en piezas (`petals-N`, `hearts-N`, `sparkles-N`).
6. Calcula el centro de cada flor (`anchorX`, `anchorY`) y su ancho (`headWidth`) ignorando tallos y hojas.

`tools/gen_manifest.py` genera `src/data/assets.generated.ts` con esas medidas reales.
Para regenerar todo: extrae el zip en `../recursos_ramo` y ejecuta `npm run assets`.

## Cambio de estilo (2026-12-06)
El envoltorio ya **no usa las fotos** `wrapping/*.webp`: ahora es vectorial (`src/lib/wrapArt.ts`), nítido a cualquier tamaño y en 8 colores. Las fotos de papel siguen en `public/assets/wrapping` pero no se usan. Se quitó la música.

## Limitaciones reales de los recursos actuales
- **Resolución baja.** Las flores miden unos 130–175 px y el papel unos 100–115 px de ancho. En pantalla
  el papel se amplía 3–5 veces y se ve **borroso en los bordes**, sobre todo en móviles con pantallas de alta densidad.
  Las flores aguantan mejor, pero tampoco son nítidas a tamaño completo.
- **Cada variante de color es una foto.** No se recolorea con filtros, así que solo se ofrecen los colores que tienen foto.
- **El sobre es una sola imagen.** Las solapas no se despliegan por separado; la apertura se sugiere con el
  brillo del sello, la inclinación y la salida de la carta.
- **Los fondos son JPG muy pequeños** (≈ 130 × 225). Se usan desenfocados a propósito, como profundidad de campo.

## Lista exacta de recursos para alcanzar calidad «floristería de lujo»
Formato: **PNG con transparencia** (fondo recortado limpio, sin halos), fotografía de estudio o render,
luz suave desde arriba a la izquierda y vista frontal ligeramente elevada. Se convierten a WebP con el script.

| Carpeta | Archivo | Tamaño mínimo | Notas |
|---|---|---|---|
| flowers/ | rose-pink, rose-hot-pink, rose-red, rose-white | 800 × 800 | Solo la cabeza y 3–4 cm de tallo, sin hojas sueltas |
| flowers/ | rose-cream, rose-yellow | 800 × 800 | **Faltan** (colores crema y amarillo suave) |
| flowers/ | lily-white, lily-pink | 900 × 900 | Lirio oriental abierto, estambres visibles |
| flowers/ | tulip-pink, tulip-cream, tulip-white, tulip-lavender, tulip-yellow | 600 × 900 | Una flor por imagen (hoy son pares); faltan 3 colores |
| flowers/ | peony-pink, peony-white, peony-cream | 900 × 900 | Falta crema |
| flowers/ | hydrangea-pink, hydrangea-lavender, hydrangea-white | 900 × 900 | Falta blanco |
| flowers/ | orchid-white, orchid-pink, orchid-lavender | 800 × 800 | Falta lavanda |
| flowers/ | daisy, lavender, babys-breath | 800 × 800 | Ramita individual |
| flowers/ | dried-flowers | 800 × 800 | **Falta** (flores secas) |
| foliage/ | eucalyptus-1..3, greenery-1..3 | 600 × 900 | Varias ramitas distintas para evitar repeticiones |
| wrapping/ | `<color>-back`, `<color>-front` | 2000 × 2400 | **Prioridad alta.** Dos capas por color: hoja trasera en abanico y bolsillo delantero |
| ribbons/ | pink, white, red, gold, lace, double, romantic | 1000 × 1000 | Falta el «lazo estilo romántico» |
| decorations/ | envelope-closed, envelope-flap-open, wax-seal | 1000 × 1000 | Por separado, para animar las solapas y el sello |
| backgrounds/ | garden, window | 2560 × 1440 (JPG/WebP) | Versión desenfocada o con profundidad de campo |


## Paquete de mejoras (`ramo_mejoras.zip`, 2026-12-07)

Se revisó cada archivo por separado. Solo se usaron los que suponen una mejora real; los originales están en `tools/sources/ramo_mejoras/` y `tools/bake_refinement.py` genera las versiones optimizadas.

| Archivo del paquete | Uso en la página | Resultado |
|---|---|---|
| `textures/ivory.webp` (1024 px) | Papel de la carta | `textures/paper-ivory.webp` (768 px, grano realzado 1,8×, repetido en pequeño) |
| `textures/blush.webp` | Exterior del sobre de la carta | `textures/paper-blush.webp` (512 px) |
| `textures/cream.webp` | Interior del sobre; grano neutro del envoltorio (multiplicar) | `textures/paper-cream.webp`, `textures/paper-grain.webp` |
| `lighting/warm_glow.png` | Resplandor cálido detrás del ramo | `effects/warm-glow.webp` (recortado, 512 px) |
| `lighting/contact_shadow.png` | Sombra de contacto bajo el ramo | `effects/contact-shadow.webp` (recortado, 512 × 222) |
| `lighting/soft_bokeh.png` | Partícula de bokeh pequeña del fondo | `effects/soft-bokeh.webp` (128 px) |
| `*/reference_*.webp`, `reference_full.webp` | **No se usan como recursos**: son recortes de ~94 × 127 px de una lámina conceptual, con fondo incluido. Sirvieron solo como referencia de estilo (pliegues en abanico, ribete dorado, papel marfil con sello de cera, luz champán). | — |

También se generaron pétalos desenfocados (`particles/petals-N-soft.webp`) para la capa cercana del fondo, y las flores se volvieron a hornear desde las fotos originales con un contorno más fino y cálido (`tools/bake_sticker.py`).
