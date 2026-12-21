/**
 * Why do some negatives match an indexed frame at (or under) the operating
 * threshold? Inspects the matched index row of each such negative (S20a).
 *
 * @module scripts/scene-index/eval-diagnose
 */
import { colorLayoutFlatness } from '@lib/scene-fingerprint'
import { distances, type Descriptor } from './eval-distance'
import { flagRows, FILTER_DEFAULTS } from './eval-filter'
import type { SceneIndex } from './eval-index'
import type { LoadedQuery, TrimMode } from './eval-query'
import type { ConfigResult } from './eval-run'

export type Cause = 'low-information' | 'shared' | 'similar-art' | 'other'

export interface DiagnosedNegative {
  config: string
  query: string
  hard: boolean
  distance: number
  malId: number
  episode: number
  ptsMs: number
  /** Color Layout AC flatness of the matched frame (0 = solid). */
  flatness: number
  /** Distinct anime holding the same descriptor value as the matched frame. */
  sharedAnime: number
  /** The matched frame is flagged by the shared-frame filter (radius 4). */
  sharedFlag: boolean
  queryLow: boolean
  cause: Cause
}

/** Configs diagnosed: every descriptor at its usual trim (ids of the grid). */
export const DIAGNOSED = [
  'phash+dhash|fps=pass|trim=off',
  'phash+dhash|fps=pass|trim=cut',
  'phash|fps=pass|trim=off',
  'dhash|fps=pass|trim=off',
  'cl-l2|fps=pass|trim=off',
  'cl-l2|fps=pass|trim=cut',
  'cl-mpeg7|fps=pass|trim=cut',
]

type Key = (r: number) => string

const keyOf = (ix: SceneIndex, d: Descriptor): Key => {
  const p = (r: number) => `${ix.phashHi[r]}:${ix.phashLo[r]}`
  const h = (r: number) => `${ix.dhashHi[r]}:${ix.dhashLo[r]}`
  if (d === 'phash') return p
  if (d === 'dhash') return h
  if (d === 'phash+dhash') return (r) => `${p(r)}:${h(r)}`
  return (r) => ix.cl.subarray(r * 33, r * 33 + 33).join(',')
}

/** Cause of a false match, most specific explanation first. */
export const classify = (
  d: Pick<
    DiagnosedNegative,
    'distance' | 'flatness' | 'sharedAnime' | 'sharedFlag' | 'queryLow'
  >,
  maxFlatness = FILTER_DEFAULTS.maxFlatness
): Cause => {
  if (d.queryLow || d.flatness <= maxFlatness) return 'low-information'
  if (d.sharedAnime >= 2 || d.sharedFlag) return 'shared'
  return d.distance > 0 ? 'similar-art' : 'other'
}

const nearest = (d: Float64Array): number => {
  let best = 0
  for (let r = 1; r < d.length; r++) if (d[r] < d[best]) best = r
  return best
}

/** Negatives accepted at each diagnosed config's operating threshold. */
export const diagnoseNegatives = (
  ix: SceneIndex,
  queries: LoadedQuery[],
  results: ConfigResult[]
): DiagnosedNegative[] => {
  const { shared } = flagRows(ix)
  const out: DiagnosedNegative[] = []
  for (const id of DIAGNOSED) {
    const res = results.find((r) => r.config.id === id)
    if (!res || res.operatingThreshold === null) continue
    const { desc, trim } = res.config
    const hits: { q: LoadedQuery; row: number; dist: number }[] = []
    for (const q of queries.filter((x) => !x.truth.truth)) {
      const variants = q.desc[trim as TrimMode]
      const d = distances(ix, desc, variants[0])
      for (const v of variants.slice(1)) {
        const e = distances(ix, desc, v)
        for (let r = 0; r < d.length; r++) if (e[r] < d[r]) d[r] = e[r]
      }
      const row = nearest(d)
      if (d[row] <= res.operatingThreshold) hits.push({ q, row, dist: d[row] })
    }
    const key = keyOf(ix, desc)
    const wanted = new Set(hits.map((h) => key(h.row)))
    const holders = new Map<string, Set<number>>()
    if (wanted.size)
      for (let r = 0; r < ix.n; r++) {
        const k = key(r)
        if (wanted.has(k))
          (holders.get(k) ?? holders.set(k, new Set()).get(k))?.add(
            ix.files[ix.file[r]].malId
          )
      }
    for (const { q, row, dist } of hits) {
      const f = ix.files[ix.file[row]]
      const base = {
        distance: dist,
        flatness: colorLayoutFlatness(ix.cl.subarray(row * 33, row * 33 + 33)),
        sharedAnime: holders.get(key(row))?.size ?? 1,
        sharedFlag: shared[row] === 1,
        queryLow: q.lowInformation,
      }
      out.push({
        config: id,
        query: q.truth.id,
        hard: q.truth.negative?.hard ?? false,
        malId: f.malId,
        episode: f.episode,
        ptsMs: ix.ptsMs[row],
        ...base,
        cause: classify(base),
      })
    }
  }
  return out
}
