/**
 * Postgres benchmark of the pHash+dHash `bit_count` full scan (S18, T20).
 * Loads the pilot's rows (1 fps and 3 fps) into UNLOGGED scratch tables
 * `scene_bench_*`, replicates them with bit-flipped hashes to the 100- and
 * 500-anime row counts extrapolated from the pilot, measures top-1000 scan
 * latency with default and 0 parallel workers, then drops the tables.
 *
 * Usage (repo root, `DATABASE_URL` in env):
 *   bun scripts/scene-index/pg-bench.ts [--max-rows 50000000] [--queries 20]
 * Writes `<data dir>/eval/pg-bench.json`; `eval.ts --report-only` adds the
 * section to the report. No migration, no app table.
 *
 * @module scripts/scene-index/pg-bench
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { dirname, join } from 'node:path'
import { DATA_DIR } from './config'
import { loadIndex, subsample, type SceneIndex } from './eval-index'
import { FULL_SECONDS } from './eval-recommend'
import { describeQuery } from './eval-query'
import {
  connect,
  createTable,
  dropBench,
  growTo,
  loadRows,
  measure,
  type HashRow,
} from './pg-bench-sql'
import type { PgBench, PgTier } from './pg-bench-types'

const arg = (n: string, d: number) => {
  const i = process.argv.indexOf(`--${n}`)
  return i >= 0 ? Number(process.argv[i + 1]) : d
}
const MAX_ROWS = arg('max-rows', 50_000_000)
const N_QUERIES = arg('queries', 20)
const signed = (hi: number, lo: number) =>
  BigInt.asIntN(64, (BigInt(hi) << 32n) | BigInt(lo)).toString()

const hashRows = (ix: SceneIndex): HashRow[] =>
  Array.from(ix.file, (file, r) => ({
    file,
    pts: ix.ptsMs[r],
    phash: signed(ix.phashHi[r], ix.phashLo[r]),
    dhash: signed(ix.dhashHi[r], ix.dhashLo[r]),
  }))

/** Hashes of real original positive frames (fitted, no trim). */
const realQueries = async (): Promise<[string, string][]> => {
  const dir = join(DATA_DIR, 'queries', 'positive')
  const out: [string, string][] = []
  for (const f of readdirSync(dir).sort()) {
    if (!f.endsWith('.jpg') || f.includes('~') || out.length >= N_QUERIES)
      continue
    const [d] = (await describeQuery(readFileSync(join(dir, f)))).desc.off
    out.push([signed(d.phashHi, d.phashLo), signed(d.dhashHi, d.dhashLo)])
  }
  return out
}

const started = performance.now()
const full = loadIndex()
const queries = await realQueries()
const admin = await connect()
const tiers: PgTier[] = []
let cap: number | null = null
try {
  await dropBench(admin)
  for (const fps of [1, 3]) {
    const ix = subsample(full, fps)
    const secs = ix.files.reduce((s, f) => s + f.windowSec, 0)
    const fullRows = Math.round((ix.n / secs) * FULL_SECONDS)
    const base = `scene_bench_base_${fps}`
    const t = `scene_bench_${fps}fps`
    await createTable(admin, base)
    await loadRows(admin, base, hashRows(ix))
    await createTable(admin, t)
    const targets: [string, number][] = [
      ['pilot', ix.n],
      ['100 anime (est.)', Math.round(fullRows / 5)],
      ['500 anime (est.)', fullRows],
    ]
    for (const [label, want] of targets) {
      const target = Math.min(want, MAX_ROWS)
      if (target < want) cap = MAX_ROWS
      const t0 = performance.now()
      const rows = await growTo(admin, t, base, ix.n, target)
      const loadSec = (performance.now() - t0) / 1000
      const size = Number(
        (await admin.query(`SELECT pg_total_relation_size('${t}') s`)).rows[0].s
      )
      const warmRuns = rows > 1e7 ? 10 : 30
      const runs = [
        await measure(t, queries, undefined, warmRuns, 5),
        await measure(t, queries, 0, warmRuns, 5),
      ]
      tiers.push({
        label,
        fps,
        rows,
        targetRows: want,
        tableMB: size / 1e6,
        loadSec,
        runs,
      })
      console.error(
        `[pg-bench] ${fps} fps ${label}: ${rows} rows ${(size / 1e6).toFixed(0)} MB ` +
          runs
            .map((r) => `w${r.workers} warm p50 ${r.warm.p50.toFixed(0)} ms`)
            .join(', ')
      )
    }
    await admin.query(`DROP TABLE ${t}, ${base}`)
  }
  const info = async (q: string) =>
    Object.values((await admin.query(q)).rows[0])[0] as string
  const result: PgBench = {
    createdAt: new Date().toISOString(),
    server: {
      version: (await info('SELECT version()')).split(',')[0],
      sharedBuffers: await info('SHOW shared_buffers'),
      defaultWorkers: Number(
        await info('SHOW max_parallel_workers_per_gather')
      ),
      cpus: cpus().length,
    },
    queries: queries.length,
    rowCap: cap,
    totalSec: (performance.now() - started) / 1000,
    tiers,
  }
  const out = join(DATA_DIR, 'eval', 'pg-bench.json')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, JSON.stringify(result, null, 1))
  console.log(`pg-bench: ${out}`)
} finally {
  await dropBench(admin)
  await admin.end()
}
