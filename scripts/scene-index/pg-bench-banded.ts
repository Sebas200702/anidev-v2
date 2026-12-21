/**
 * Postgres benchmark of a banded (multi-index hashing) pHash+dHash lookup vs
 * the exact `bit_count` full scan (S20c, T23). Same tiers as `pg-bench.ts`
 * (pilot, 100 and 500 anime extrapolated, 1 fps / 3 fps / passthrough) in
 * UNLOGGED scratch tables `scene_bench_b_*`, dropped at the end.
 *
 * Usage (repo root, `DATABASE_URL` in env, `SCENE_PILOT_DIR` set):
 *   bun scripts/scene-index/pg-bench-banded.ts [--max-rows 160000000]
 *     [--fps 1,3,0] (0 = passthrough) [--recall 120]
 * Writes `<data dir>/eval/pg-bench-banded.json`; `eval.ts --report-only` adds
 * the section to the report. No migration, no app table.
 *
 * @module scripts/scene-index/pg-bench-banded
 */
import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DATA_DIR } from './config'
import { loadIndex, subsample, type SceneIndex } from './eval-index'
import { FULL_SECONDS } from './eval-recommend'
import { sampleQueries } from './pg-bench-banded-queries'
import {
  bandedParams,
  bandedSql,
  buildIndexes,
  createBandedTable,
  dropIndexes,
  fullSql,
  growFar,
  indexBytes,
} from './pg-bench-banded-sql'
import {
  candidateCounts,
  latency,
  recall,
  usesBitmap,
} from './pg-bench-banded-measure'
import type { BandedTier, PgBenchBanded } from './pg-bench-banded-types'
import {
  connect,
  createTable,
  dropBench,
  loadRows,
  type HashRow,
} from './pg-bench-sql'

const arg = (n: string, d: string) => {
  const i = process.argv.indexOf(`--${n}`)
  return i >= 0 ? process.argv[i + 1] : d
}
/** ~190 B per row incl. the eight indexes; keeps scratch under 40 GB. */
const MAX_ROWS = Number(arg('max-rows', String(Math.floor(40e9 / 190))))
const FPS = arg('fps', '1,3,0').split(',').map(Number)
const RECALL_N = Number(arg('recall', '120'))
const signed = (hi: number, lo: number) =>
  BigInt.asIntN(64, (BigInt(hi) << 32n) | BigInt(lo)).toString()

const hashRows = (ix: SceneIndex): HashRow[] =>
  Array.from(ix.file, (file, r) => ({
    file,
    pts: ix.ptsMs[r],
    phash: signed(ix.phashHi[r], ix.phashLo[r]),
    dhash: signed(ix.dhashHi[r], ix.dhashLo[r]),
  }))

const freeGB = () =>
  Number(
    execSync('df -BG --output=avail / | tail -1', {
      env: { PATH: '/usr/local/bin:/usr/bin:/bin' },
    })
      .toString()
      .replace(/\D/g, '')
  )

const started = performance.now()
const full = loadIndex()
const sample = await sampleQueries(RECALL_N)
const queries = sample.all
const admin = await connect()
const tiers: BandedTier[] = []
let cap: number | null = null
try {
  await dropBench(admin)
  for (const fps of FPS) {
    const ix = fps ? subsample(full, fps) : full
    const secs = ix.files.reduce((s, f) => s + f.windowSec, 0)
    const fullRows = Math.round((ix.n / secs) * FULL_SECONDS)
    const base = `scene_bench_b_base_${fps}`
    const t = `scene_bench_b_${fps}fps`
    await createTable(admin, base)
    await loadRows(admin, base, hashRows(ix))
    await createBandedTable(admin, t)
    const targets: [string, number][] = [
      ['pilot', ix.n],
      ['100 anime (est.)', Math.round(fullRows / 5)],
      ['500 anime (est.)', fullRows],
    ]
    for (const [label, want] of targets) {
      const target = Math.min(want, MAX_ROWS)
      if (target < want) cap = MAX_ROWS
      if (freeGB() < 60) throw new Error('less than 60 GB free: stopping')
      const t0 = performance.now()
      await dropIndexes(admin, t)
      const rows = await growFar(admin, t, base, ix.n, target)
      const loadSec = (performance.now() - t0) / 1000
      const buildSec = await buildIndexes(admin, t)
      await admin.query(`VACUUM ANALYZE ${t}`)
      let nRecall = queries.length
      if (rows > 1e8) nRecall = 40
      else if (rows > 2e7) nRecall = 80
      const rq = sample.pick(nRecall)
      const params = queries.map(bandedParams)
      const size = async (q: string) => Number((await admin.query(q)).rows[0].s)
      const tier: BandedTier = {
        label,
        fps,
        rows,
        targetRows: want,
        tableMB: (await size(`SELECT pg_relation_size('${t}') s`)) / 1e6,
        indexMB: (await indexBytes(admin, t)) / 1e6,
        loadSec,
        buildSec,
        candidates: await candidateCounts(admin, t, queries),
        bitmapPlan: await usesBitmap(admin, t, queries[0]),
        banded: await latency(bandedSql(t, 1000), params),
        full: await latency(
          fullSql(t, 1000),
          queries.map(([p, d]) => [p, d])
        ),
        recall: await recall(admin, t, rq),
      }
      tiers.push(tier)
      console.error(
        `[banded] ${fps} fps ${label}: ${rows} rows, cand p50 ${tier.candidates.p50}, banded warm p50 ${tier.banded.warm.p50.toFixed(1)} ms vs full ${tier.full.warm.p50.toFixed(0)} ms, recall@1 ${(tier.recall.at1 * 100).toFixed(1)}%`
      )
    }
    await admin.query(`DROP TABLE ${t}, ${base}`)
  }
  const result: PgBenchBanded = {
    createdAt: new Date().toISOString(),
    queries: sample.counts,
    rowCap: cap,
    totalSec: (performance.now() - started) / 1000,
    tiers,
  }
  const out = join(DATA_DIR, 'eval', 'pg-bench-banded.json')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, JSON.stringify(result, null, 1))
  console.log(`pg-bench-banded: ${out}`)
} finally {
  await dropBench(admin)
  await admin.end()
}
