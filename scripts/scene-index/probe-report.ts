/**
 * Table and aggregate printout of `probe-compare` (S28 T41).
 *
 * @module scripts/scene-index/probe-report
 */
import type { OffsetSummary } from './probe-offset'
import { levelsHint, type PixelStats } from './probe-stats'

export interface ProbeRow {
  index: number
  ptsMs: number
  currentTime: number
  mediaTime: number | null
  /** Best ffmpeg frame time minus the browser pts, ms. */
  offsetMs: number
  dist: number
  dist0: number
  /** Distance between the browser's reported pHash and the pHash of its PNG. */
  selfDist: number
  stats: PixelStats
}

const f = (v: number, d = 1) => v.toFixed(d)

/** Prints one line per frame. */
export const printRows = (rows: readonly ProbeRow[]) => {
  console.log(
    ' #   pts(ms)  best(ms)  dBest  d@0  self  dLuma  stdR  gain  off   gamma  mae'
  )
  for (const r of rows)
    console.log(
      [
        String(r.index).padStart(2),
        String(r.ptsMs).padStart(9),
        String(r.offsetMs).padStart(8),
        String(r.dist).padStart(6),
        String(r.dist0).padStart(4),
        String(r.selfDist).padStart(5),
        f(r.stats.meanLumaDiff).padStart(6),
        f(r.stats.stdRatio, 2).padStart(5),
        f(r.stats.gain, 2).padStart(5),
        f(r.stats.offset).padStart(5),
        f(r.stats.gamma, 2).padStart(6),
        f(r.stats.mae).padStart(5),
      ].join('  ')
    )
}

/** Mean of each pixel statistic over the rows. */
export const meanStats = (rows: readonly ProbeRow[]): PixelStats => {
  const avg = (k: keyof PixelStats) =>
    rows.reduce((s, r) => s + r.stats[k], 0) / (rows.length || 1)
  return {
    meanLumaDiff: avg('meanLumaDiff'),
    stdRatio: avg('stdRatio'),
    gain: avg('gain'),
    offset: avg('offset'),
    gamma: avg('gamma'),
    mae: avg('mae'),
  }
}

/** Prints the aggregate block. */
export const printAggregate = (
  s: OffsetSummary,
  m: PixelStats,
  maxDistance: number
) => {
  console.log(
    `\nAggregate over ${s.n} frames (match = pHash <= ${maxDistance}):`
  )
  console.log(
    `  pHash at offset 0: mean ${f(s.meanAtZero)}, within ${s.pctWithinAtZero}%`
  )
  console.log(
    `  pHash at best offset: mean ${f(s.meanBest)}, within ${s.pctWithinBest}%`
  )
  console.log(
    `  best offset: median ${s.medianOffsetMs} ms, ${s.pctBestAtZero}% within 50 ms of 0`
  )
  console.log(
    `  pixels: dLuma ${f(m.meanLumaDiff)}, std ratio ${f(m.stdRatio, 2)}, gain ${f(m.gain, 2)}, offset ${f(m.offset)}, gamma ${f(m.gamma, 2)}, MAE ${f(m.mae)}`
  )
  console.log(`  levels: ${levelsHint(m.gain, m.offset)}`)
}
