/**
 * Per-episode result and run aggregation of the S28 spot-check bench.
 *
 * @module scripts/scene-index/spot-check-aggregate
 */

/** Nearest-rank percentile (`p` in 0-100); 0 for an empty list. */
export const percentile = (values: readonly number[], p: number): number => {
  if (values.length === 0) return 0
  const s = [...values].sort((a, b) => a - b)
  return s[Math.max(0, Math.ceil((p / 100) * s.length) - 1)]
}

export interface EpisodeResult {
  malId: number
  ep: number
  resolveMs: number
  downloadMs: number
  decodeMs: number
  hashMs: number
  bytes: number
  segments: number
  /** Per checked timestamp: min Hamming, or `null` with no stored frame nearby. */
  distances: (number | null)[]
  /** The source matches the provider the frames were indexed from. */
  sameSource?: boolean
}

export const totalMs = (e: EpisodeResult): number =>
  e.resolveMs + e.downloadMs + e.decodeMs + e.hashMs

const BUCKETS: [string, number][] = [
  ['0', 0],
  ['1-3', 3],
  ['4-7', 7],
  ['8-12', 12],
  ['13-20', 20],
  ['21+', Number.POSITIVE_INFINITY],
]

const stat = (v: number[]) => ({
  median: percentile(v, 50),
  p95: percentile(v, 95),
})

/** Aggregate of a bench run at `maxDistance` (the scene layer threshold). */
export const aggregate = (
  results: readonly EpisodeResult[],
  maxDistance: number
) => {
  const all = results.flatMap((r) => r.distances)
  const histogram: Record<string, number> = { none: 0 }
  for (const [name] of BUCKETS) histogram[name] = 0
  for (const d of all) {
    const name =
      d === null
        ? 'none'
        : (BUCKETS.find(([, hi]) => d <= hi) as [string, number])[0]
    histogram[name]++
  }
  const sum = (f: (e: EpisodeResult) => number) => results.map(f)
  return {
    episodes: results.length,
    checks: all.length,
    maxDistance,
    matchRate:
      all.length === 0
        ? 0
        : all.filter((d) => d !== null && d <= maxDistance).length / all.length,
    totalMs: stat(sum(totalMs)),
    resolveMs: stat(sum((e) => e.resolveMs)),
    downloadMs: stat(sum((e) => e.downloadMs)),
    decodeMs: stat(sum((e) => e.decodeMs)),
    hashMs: stat(sum((e) => e.hashMs)),
    bytes: stat(sum((e) => e.bytes)),
    segments: stat(sum((e) => e.segments)),
    histogram,
  }
}
