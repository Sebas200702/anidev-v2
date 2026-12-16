/**
 * Runs one configuration over all queries and aggregates its metrics.
 *
 * @module scripts/scene-index/eval-run
 */
import {
  groupMatches,
  percentile,
  scoreQuery,
  sweepThresholds,
  topK,
  zeroFpPoint,
  type Hit,
} from '@lib/scene-fingerprint'
import type { Scored, SweepPoint } from '@lib/scene-fingerprint/search-metrics'
import type { EvalConfig } from './eval-configs'
import { DESCRIPTOR_BYTES, distances } from './eval-distance'
import { subsample, type SceneIndex } from './eval-index'
import type { LoadedQuery } from './eval-query'

const TOP_FRAMES = 1000

/** Share of queries scoring true on one criterion. */
export interface Rates {
  n: number
  anime: number
  episode: number
  time: number
  recall10: number
}

export interface ConfigResult {
  config: EvalConfig
  rows: number
  bytes: number
  /** Index rows per second of indexed video. */
  rowsPerSec: number
  positives: Rates
  inPass: Rates
  secondary: Rates
  negatives: { n: number; top1Min: number | null }
  sweep: SweepPoint[]
  zeroFp: SweepPoint | null
  latencyMs: { p50: number; p95: number; nsPerRow: number }
}

const rates = (scores: ReturnType<typeof scoreQuery>[]): Rates => {
  const share = (k: keyof (typeof scores)[number]) =>
    scores.length ? scores.filter((s) => s[k]).length / scores.length : 0
  return {
    n: scores.length,
    anime: share('anime'),
    episode: share('episode'),
    time: share('time'),
    recall10: share('recall10'),
  }
}

/** Searches one query: min distance over its variants, top 1000, 5 s groups. */
const search = (ix: SceneIndex, cfg: EvalConfig, q: LoadedQuery) => {
  const variants = q.desc[cfg.trim]
  const d = distances(ix, cfg.desc, variants[0])
  for (const v of variants.slice(1)) {
    const e = distances(ix, cfg.desc, v)
    for (let r = 0; r < d.length; r++) if (e[r] < d[r]) d[r] = e[r]
  }
  const hits: Hit[] = Array.from(topK(d, TOP_FRAMES), (r) => ({
    file: ix.file[r],
    ptsMs: ix.ptsMs[r],
    distance: d[r],
  }))
  return groupMatches(hits, 5000, 10)
}

export const runConfig = (
  full: SceneIndex,
  cfg: EvalConfig,
  queries: LoadedQuery[]
): ConfigResult => {
  const ix = subsample(full, cfg.fps)
  const secs = ix.files.reduce((s, f) => s + f.windowSec, 0)
  const run = (q: LoadedQuery) => {
    const t0 = performance.now()
    const m = search(ix, cfg, q)
    return { m, ms: performance.now() - t0 }
  }
  for (const q of queries.slice(0, 3)) run(q) // warm-up (JIT)
  const times: number[] = []
  const scores: {
    q: LoadedQuery
    s: ReturnType<typeof scoreQuery>
    d: number
  }[] = []
  const negTop: number[] = []
  for (const q of queries) {
    const { m, ms } = run(q)
    times.push(ms)
    const ranked = m.map((x) => ({
      malId: ix.files[x.file].malId,
      episode: ix.files[x.file].episode,
      tSec: x.ptsMs / 1000,
    }))
    const d = m[0]?.distance ?? Number.POSITIVE_INFINITY
    if (q.truth.truth)
      scores.push({ q, s: scoreQuery(ranked, q.truth.truth), d })
    else negTop.push(d)
  }
  const pos: Scored[] = scores.map((x) => ({
    distance: x.d,
    correct: x.s.anime,
  }))
  const role = (r: string) =>
    rates(scores.filter((x) => x.q.truth.source.role === r).map((x) => x.s))
  const bytes = ix.n * (4 + DESCRIPTOR_BYTES[cfg.desc])
  const p50 = percentile(times, 50)
  return {
    config: cfg,
    rows: ix.n,
    bytes,
    rowsPerSec: secs ? ix.n / secs : 0,
    positives: rates(scores.map((x) => x.s)),
    inPass: role('primary'),
    secondary: role('secondary'),
    negatives: {
      n: negTop.length,
      top1Min: negTop.length ? Math.min(...negTop) : null,
    },
    sweep: sweepThresholds(pos, negTop, 25),
    zeroFp: zeroFpPoint(pos, negTop),
    latencyMs: {
      p50,
      p95: percentile(times, 95),
      nsPerRow: ix.n ? (p50 * 1e6) / ix.n : 0,
    },
  }
}
