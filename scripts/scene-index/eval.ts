/**
 * Scene-index pilot evaluator. Usage:
 * `bun scripts/scene-index/eval.ts [--report-only] [--out docs/research/scene-index-pilot.md]`
 * Data dir: `SCENE_PILOT_DIR` (default `~/anidev-scene-pilot`). Everything is
 * local and in memory: no network, no ffmpeg.
 *
 * @module scripts/scene-index/eval
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { DATA_DIR } from './config'
import { diagnoseNegatives } from './eval-diagnose'
import { buildConfigs } from './eval-configs'
import { summarizeDataset } from './eval-dataset'
import { applyFrameFilter } from './eval-filter'
import { loadIndex } from './eval-index'
import { loadQueries } from './eval-query'
import { renderReport, type EvalResults } from './eval-report'
import { runConfig } from './eval-run'
import type { PgBenchBanded } from './pg-bench-banded-types'
import type { PgBench } from './pg-bench-types'

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(name)
  return i >= 0 ? process.argv[i + 1] : undefined
}
const resultsFile = join(DATA_DIR, 'eval', 'results.json')
const pgFile = join(DATA_DIR, 'eval', 'pg-bench.json')
const bandedFile = join(DATA_DIR, 'eval', 'pg-bench-banded.json')
const out = resolve(arg('--out') ?? 'docs/research/scene-index-pilot.md')

const evaluate = async (): Promise<EvalResults> => {
  const index = loadIndex()
  const queries = await loadQueries()
  if (index.n === 0 || queries.length === 0)
    throw new Error(
      `Nothing to evaluate in ${DATA_DIR} (rows ${index.n}, queries ${queries.length})`
    )
  const configs = buildConfigs()
  const filtered = applyFrameFilter(index)
  console.log(`frame filter: ${JSON.stringify(filtered.stats)}`)
  const results = configs.map((c) => {
    const r = runConfig(c.filter === 'off' ? index : filtered.ix, c, queries)
    if (c.filter !== 'off') r.filterStats = filtered.stats
    console.log(
      `${c.id.padEnd(40)} rows ${String(r.rows).padStart(7)} top1 ${(r.positives.anime * 100).toFixed(1)}% p50 ${r.latencyMs.p50.toFixed(2)}ms`
    )
    return r
  })
  return {
    createdAt: new Date().toISOString(),
    dataset: summarizeDataset(DATA_DIR, queries),
    configs: results,
    diagnosis: diagnoseNegatives(index, queries, results),
  }
}

const main = async () => {
  let results: EvalResults
  if (process.argv.includes('--report-only')) {
    if (!existsSync(resultsFile))
      throw new Error(`No ${resultsFile}; run without --report-only`)
    results = JSON.parse(readFileSync(resultsFile, 'utf8'))
  } else {
    results = await evaluate()
    mkdirSync(dirname(resultsFile), { recursive: true })
    writeFileSync(resultsFile, JSON.stringify(results, null, 1))
    console.log(`results: ${resultsFile}`)
  }
  mkdirSync(dirname(out), { recursive: true })
  const pg: PgBench | null = existsSync(pgFile)
    ? JSON.parse(readFileSync(pgFile, 'utf8'))
    : null
  const banded: PgBenchBanded | null = existsSync(bandedFile)
    ? JSON.parse(readFileSync(bandedFile, 'utf8'))
    : null
  writeFileSync(out, renderReport(results, pg, banded))
  console.log(`report: ${out}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
