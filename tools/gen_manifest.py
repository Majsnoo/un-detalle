"""Genera src/data/assets.generated.ts desde public/assets/asset-report.json (datos medidos, no inventados)."""
import json
r = json.load(open('public/assets/asset-report.json', encoding='utf-8'))
lines = ['// ARCHIVO GENERADO por tools/gen_manifest.py — no editar a mano.',
         '// Dimensiones reales en píxeles de cada WebP en /public/assets.',
         'export interface RawAsset { path: string; width: number; height: number; anchorX?: number; anchorY?: number; headWidth?: number; pad?: number }',
         'export const RAW_ASSETS = {']
for k, v in r.items():
    lines.append(f'  {json.dumps(k)}: {json.dumps(v)},')
lines.append('} as const satisfies Record<string, RawAsset>;')
lines.append('export type AssetKey = keyof typeof RAW_ASSETS;')
open('src/data/assets.generated.ts', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('ok', len(r))
