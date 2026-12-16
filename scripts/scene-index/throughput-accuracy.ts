/**
 * Accuracy of the throughput modes against the 100-anime pilot index.
 *
 * For each mode a merged index is built (symlinks): the pilot index with the
 * subset episodes replaced by the mode's re-indexed windows. Queries are the
 * pilot's own positives of those episodes (plus every negative), so the only
 * difference between rows is how those episodes were decoded.
 *
 * Usage: `bun scripts/scene-index/throughput-accuracy.ts <pilotDir> <root> <mode>...`
 * (`<root>/<mode>` are `run.ts` data dirs; the pilot itself is row `pilot`).
 *
 * @module scripts/scene-index/throughput-accuracy
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { EvalConfig } from './eval-configs'
import { loadIndex } from './eval-index'
import { loadQueries } from './eval-query'
import { runConfig } from './eval-run'

const [pilot, root, ...modes] = process.argv.slice(2)
if (!pilot || !root || modes.length === 0)
  throw new Error('usage: throughput-accuracy.ts <pilotDir> <root> <mode>...')

const CONFIGS: EvalConfig[] = [
  { id: 'cl-l2 cut', desc: 'cl-l2', trim: 'cut' },
  { id: 'phash+dhash hashTrim', desc: 'phash+dhash', trim: 'hashTrim' },
].map((c) => ({
  ...c,
  axis: 'baseline' as const,
  fps: null,
  filter: 'off' as const,
  degraded: false,
})) as EvalConfig[]

const episodesOf = (dir: string): string[] => {
  const base = join(dir, 'index')
  const out: string[] = []
  for (const mal of existsSync(base) ? readdirSync(base) : [])
    for (const f of readdirSync(join(base, mal)))
      if (f.endsWith('.json')) out.push(`${mal}/${f.replace(/\.json$/, '')}`)
  return out
}

const merge = (mode: string): string => {
  const dir = mkdtempSync(join(tmpdir(), 'scene-merge-'))
  const mine = new Set(episodesOf(join(root, mode)))
  for (const key of episodesOf(pilot)) {
    const src = mine.has(key) ? join(root, mode) : pilot
    mkdirSync(join(dir, 'index', key.split('/')[0]), { recursive: true })
    for (const ext of ['json', 'bin'])
      symlinkSync(
        join(src, 'index', `${key}.${ext}`),
        join(dir, 'index', `${key}.${ext}`)
      )
  }
  return dir
}

const subset = new Set(episodesOf(join(root, modes[0])))
const all = await loadQueries(pilot)
const queries = all.filter(
  (q) =>
    !q.truth.variant &&
    (q.truth.truth === null ||
      subset.has(`${q.truth.truth.malId}/${q.truth.truth.episode}`))
)
const pct = (x: number) => `${(x * 100).toFixed(1)}%`
console.log(
  `subset episodes ${subset.size}; positives ${queries.filter((q) => q.truth.truth).length}; negatives ${queries.filter((q) => !q.truth.truth).length}`
)
console.log(
  '| mode | config | rows (subset) | rows (merged) | positives n | top-1 anime | top-1 +-5 s | in-pass anime / +-5 s | secondary anime / +-5 s | lowest negative distance |'
)
console.log('|---|---|---|---|---|---|---|---|---|---|')
for (const mode of ['pilot', ...modes]) {
  const dir = mode === 'pilot' ? pilot : merge(mode)
  const ix = loadIndex(dir)
  const sub = ix.files.reduce(
    (n, f, i) =>
      subset.has(`${f.malId}/${f.episode}`)
        ? n + ix.file.reduce((c, x) => c + (x === i ? 1 : 0), 0)
        : n,
    0
  )
  for (const cfg of CONFIGS) {
    const r = runConfig(ix, cfg, queries)
    console.log(
      `| ${mode} | ${cfg.id} | ${sub} | ${r.rows} | ${r.positives.n} | ${pct(r.positives.anime)} | ${pct(r.positives.time)} | ${pct(r.inPass.anime)} / ${pct(r.inPass.time)} | ${pct(r.secondary.anime)} / ${pct(r.secondary.time)} | ${r.negatives.top1Min?.toFixed(2)} |`
    )
  }
}
process.exit(0)
