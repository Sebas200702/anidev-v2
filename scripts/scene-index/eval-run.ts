/**
 * Runs one configuration over all queries and aggregates its metrics.
 *
 * @module scripts/scene-index/eval-run
 */
import {
  operatingThreshold,
  percentile,
  scoreQuery,
  sweepThresholds,
  zeroFpPoint,
} from '@lib/scene-fingerprint'
import type { Scored } from '@lib/scene-fingerprint/search-metrics'
import type { EvalConfig } from './eval-configs'
import type { ConfigResult } from './eval-run-types'
import { DESCRIPTOR_BYTES } from './eval-distance'
import { subsample, type SceneIndex } from './eval-index'
import { type NegativeTop, splitNegatives } from './eval-negatives'
import type { LoadedQuery } from './eval-query'
import { search } from './eval-search'
import { byVariant, rates, type ScoredPositive } from './eval-rates'

/** Share of the correct positives the operating threshold accepts. */
const OPERATING_COVERAGE = 0.95

export type { ConfigResult } from './eval-run-types'

/**
 * `full` is searched on the filtered `full` index passed by the caller; its
 * rejected queries count as misses in the positive rates but are left out of
 * the threshold and false-positive analysis (they get no answer at all).
 */
export const runConfig = (
  full: SceneIndex,
  cfg: EvalConfig,
  allQueries: LoadedQuery[]
): ConfigResult => {
  const ix = subsample(full, cfg.fps)
  const secs = ix.files.reduce((s, f) => s + f.windowSec, 0)
  const queries = cfg.degraded
    ? allQueries
    : allQueries.filter((q) => !q.truth.variant)
  const run = (q: LoadedQuery) => {
    const t0 = performance.now()
    const m = search(ix, cfg, q)
    return { m, ms: performance.now() - t0 }
  }
  for (const q of queries.slice(0, 3)) run(q) // warm-up (JIT)
  const times: number[] = []
  const scores: (ScoredPositive & { d: number; rejected: boolean })[] = []
  const negTop: NegativeTop[] = []
  const rejected = { positives: 0, negatives: 0 }
  for (const q of queries) {
    const reject = cfg.filter === 'full' && q.lowInformation
    const { m, ms } = reject ? { m: [], ms: 0 } : run(q)
    if (!q.truth.variant && !reject) times.push(ms)
    if (reject && !q.truth.variant)
      rejected[q.truth.truth ? 'positives' : 'negatives']++
    if (reject && !q.truth.truth) continue
    const top = m[0]
    const d = top?.distance ?? Number.POSITIVE_INFINITY
    if (q.truth.truth) {
      const ranked = m.map((x) => ({
        malId: ix.files[x.file].malId,
        episode: ix.files[x.file].episode,
        tSec: x.ptsMs / 1000,
      }))
      scores.push({
        variant: q.truth.variant ?? 'original',
        role: q.truth.source.role,
        score: scoreQuery(ranked, q.truth.truth),
        d,
        rejected: reject,
      })
    } else
      negTop.push({
        distance: d,
        top1MalId: top ? ix.files[top.file].malId : undefined,
        hard: q.truth.negative?.hard ?? false,
        relatedTo: q.truth.negative?.relatedTo ?? [],
      })
  }
  const base = scores.filter((x) => x.variant === 'original')
  const pos: Scored[] = base
    .filter((x) => !x.rejected)
    .map((x) => ({
      distance: x.d,
      correct: x.score.anime,
    }))
  const negD = negTop.map((x) => x.distance)
  const op = operatingThreshold(
    pos.filter((p) => p.correct).map((p) => p.distance),
    OPERATING_COVERAGE
  )
  const role = (r: string) =>
    rates(base.filter((x) => x.role === r).map((x) => x.score))
  const bytes = ix.n * (4 + DESCRIPTOR_BYTES[cfg.desc])
  const p50 = percentile(times, 50)
  return {
    config: cfg,
    rows: ix.n,
    bytes,
    rowsPerSec: secs ? ix.n / secs : 0,
    positives: rates(base.map((x) => x.score)),
    inPass: role('primary'),
    secondary: role('secondary'),
    negatives: {
      n: negD.length,
      top1Min: negD.length ? Math.min(...negD) : null,
    },
    rejected,
    operatingThreshold: op,
    negativeSplit: splitNegatives(negTop, op),
    byVariant: byVariant(scores),
    sweep: sweepThresholds(pos, negD, 25),
    zeroFp: zeroFpPoint(pos, negD),
    latencyMs: {
      p50,
      p95: percentile(times, 95),
      nsPerRow: ix.n ? (p50 * 1e6) / ix.n : 0,
    },
  }
}
