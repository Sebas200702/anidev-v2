/**
 * Writes degraded variants of every saved positive query frame: JPEG q60,
 * 50 % resize, 90 % center crop, 4:3 letterbox and a subtitle band. Offline
 * (sharp only) and idempotent: existing variant files are kept.
 *
 * Usage: `bun scripts/scene-index/variants.ts` (data dir: `SCENE_PILOT_DIR`).
 * Files land beside the original as `queries/positive/<id>~<variant>.jpg`
 * with a JSON truth that carries `variant`; the original has none.
 *
 * @module scripts/scene-index/variants
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR } from './config'
import type { QueryTruth } from './types'
import { renderVariant, VARIANTS } from './variant-render'

const dir = join(DATA_DIR, 'queries', 'positive')
let made = 0
let kept = 0
let sources = 0

for (const f of existsSync(dir) ? readdirSync(dir).sort() : []) {
  if (!f.endsWith('.json') || f.includes('~')) continue
  const truth = JSON.parse(readFileSync(join(dir, f), 'utf8')) as QueryTruth
  if (truth.variant) continue
  const jpg = join(dir, f.replace(/\.json$/, '.jpg'))
  if (!existsSync(jpg)) continue
  sources++
  const bytes = readFileSync(jpg)
  for (const name of VARIANTS) {
    if (name === 'original') continue
    const id = `${truth.id}~${name}`
    const file = join(dir, `${id}.jpg`)
    if (existsSync(file) && existsSync(file.replace(/\.jpg$/, '.json'))) {
      kept++
      continue
    }
    writeFileSync(file, await renderVariant(bytes, name))
    writeFileSync(
      file.replace(/\.jpg$/, '.json'),
      JSON.stringify({ ...truth, id, file, variant: name })
    )
    made++
  }
}
console.log(
  JSON.stringify({ dataDir: DATA_DIR, sources, made, kept, variants: VARIANTS })
)
