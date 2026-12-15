/**
 * Calibrates the S13 hash layer: scan latency at 513k rows (throwaway table),
 * step latency, positives (15 image variants) and negatives against the real
 * `hashStep` + repository, and a threshold sweep.
 *
 * Usage: bun scripts/image-hash-calibration.ts <scratch-dir> [--bench-only]
 * (writes `<scratch-dir>/results.json`; downloaded images stay in the dir).
 *
 * @remarks Reads only the local database (`DATABASE_URL`) and creates/drops
 * `tmp_hash_bench*`; never writes `anime_media_hash`. Helpers live in
 * `./image-hash-calibration/`.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  benchExact,
  benchScan,
  createBench,
  dropBench,
} from './image-hash-calibration/bench'
import { decide } from './image-hash-calibration/decide'
import { downloadAll } from './image-hash-calibration/download'
import { benchStep } from './image-hash-calibration/e2e'
import {
  negatives,
  perVariant,
  wrongHits,
} from './image-hash-calibration/report'
import {
  indexCount,
  sampleEpisodeNegatives,
  sampleOtherNegatives,
  samplePositives,
} from './image-hash-calibration/sample'
import { pool } from './image-hash-calibration/stats'
import { crossPairs, sweepRow } from './image-hash-calibration/sweep'
import type { QueryResult, Sample } from './image-hash-calibration/types'
import { VARIANTS } from './image-hash-calibration/variants'
import sharp, { type Metadata } from 'sharp'

const dir = process.argv[2]
if (!dir)
  throw new Error('usage: bun scripts/image-hash-calibration.ts <scratch-dir>')
const out: Record<string, unknown> = { startedAt: new Date().toISOString() }
const t0 = Date.now()
const benchOnly = process.argv.includes('--bench-only')
const save = () =>
  writeFileSync(
    join(dir, benchOnly ? 'results-bench.json' : 'results.json'),
    JSON.stringify(out, null, 1)
  )
const log = (m: string) =>
  console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${m}`)

out.indexRowsAtStart = await indexCount()
log(`index rows (ok): ${out.indexRowsAtStart}`)

try {
  log('creating 513k bench table')
  out.benchTable = await createBench()
  out.scan = await benchScan()
  out.exact = await benchExact()
} finally {
  await dropBench()
}
save()
log('scan bench done, table dropped')
if (benchOnly) process.exit(0)

const pos = await downloadAll(await samplePositives(300), join(dir, 'pos'))
const epi = await downloadAll(
  await sampleEpisodeNegatives(150),
  join(dir, 'neg-episode')
)
const oth = await downloadAll(
  await sampleOtherNegatives(150),
  join(dir, 'neg-other')
)
out.downloads = {
  positives: pos.ok.length,
  positivesFailed: pos.failed,
  episode: epi.ok.length,
  episodeFailed: epi.failed,
  other: oth.ok.length,
  otherFailed: oth.failed,
}
out.positiveMix = Object.fromEntries(
  [...new Set(pos.ok.map((s) => s.mediaType))].map((t) => [
    t,
    pos.ok.filter((s) => s.mediaType === t).length,
  ])
)
out.indexRowsAtMeasure = await indexCount()
log(
  `downloaded ${JSON.stringify(out.downloads)}; index rows ${out.indexRowsAtMeasure}`
)

out.step = await benchStep(pos.ok.slice(0, 50))
save()
log('step latency done')

const results: QueryResult[] = []
const runSample = async (s: Sample, variants: typeof VARIANTS) => {
  const bytes = new Uint8Array(readFileSync(s.file))
  let meta: Metadata
  try {
    meta = await sharp(bytes).metadata()
  } catch {
    return
  }
  for (const v of variants) {
    try {
      const made = await v.make(bytes, meta.width ?? 1, meta.height ?? 1)
      results.push(await decide(s, v.name, made))
    } catch {
      /* undecodable / failed variant: skipped */
    }
  }
}
await pool(pos.ok, 4, (s) => runSample(s, VARIANTS))
log(`positives done (${results.length} queries)`)
await pool([...epi.ok, ...oth.ok], 4, (s) => runSample(s, [VARIANTS[0]]))
log(`negatives done (${results.length} queries total)`)
out.indexRowsAtEnd = await indexCount()

out.results = results
out.perVariant = perVariant(results)
out.negatives = negatives(results)
out.wrongHits = wrongHits(results)
const rules = Array.from({ length: 11 }, (_, i) => i + 4).flatMap((p) => [
  { phash: p, dhash: p + 2 },
  { phash: p, dhash: 64 },
])
out.sweep = rules.map((r) => sweepRow(results, r))
const hashOf = (r: QueryResult) => ({
  phash: BigInt(`0x${r.phashHex}`),
  dhash: BigInt(`0x${r.dhashHex}`),
})
const items = [
  ...results.filter((r) => r.group === 'positive' && r.variant === 'identical'),
  ...results.filter((r) => r.group !== 'positive'),
].map((r) => ({ anime: r.trueAnime, ...hashOf(r) }))
out.crossPairs = { rules, ...crossPairs(items, rules), images: items.length }
save()
log('done; results.json written')
process.exit(0)
