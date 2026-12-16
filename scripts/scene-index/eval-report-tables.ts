/**
 * Markdown tables of the scene-index report.
 *
 * @module scripts/scene-index/eval-report-tables
 */
import type { ConfigResult } from './eval-run'

export const pct = (v: number | null | undefined, d = 1): string =>
  v === null || v === undefined ? 'n/a' : `${(v * 100).toFixed(d)}%`
export const num = (v: number, d = 1): string => v.toFixed(d)
export const mb = (bytes: number): string => `${(bytes / 1e6).toFixed(2)} MB`

export const table = (head: string[], rows: string[][]): string =>
  [
    `| ${head.join(' | ')} |`,
    `|${head.map(() => '---').join('|')}|`,
    ...rows.map((r) => `| ${r.join(' | ')} |`),
  ].join('\n')

export const label = (r: ConfigResult): string =>
  `${r.config.desc}, ${r.config.fps === null ? 'passthrough' : `${r.config.fps} fps`}, trim ${r.config.trim}${r.config.filter && r.config.filter !== 'off' ? `, filter ${r.config.filter}` : ''}`

/** Accuracy, latency and size of each config. */
export const mainTable = (rs: ConfigResult[]): string =>
  table(
    [
      'config',
      'axis',
      'rows',
      'top-1 anime',
      'top-1 episode',
      'top-1 ±5 s',
      'recall@10',
      'p50 ms',
      'p95 ms',
    ],
    rs.map((r) => [
      label(r),
      r.config.axis,
      String(r.rows),
      pct(r.positives.anime),
      pct(r.positives.episode),
      pct(r.positives.time),
      pct(r.positives.recall10),
      num(r.latencyMs.p50, 2),
      num(r.latencyMs.p95, 2),
    ])
  )

/** In-pass vs secondary-provider positives. */
export const roleTable = (rs: ConfigResult[]): string =>
  table(
    [
      'config',
      'in-pass n',
      'in-pass anime',
      'in-pass ±5 s',
      'secondary n',
      'secondary anime',
      'secondary ±5 s',
    ],
    rs.map((r) => [
      label(r),
      String(r.inPass.n),
      pct(r.inPass.anime),
      pct(r.inPass.time),
      String(r.secondary.n),
      pct(r.secondary.anime),
      pct(r.secondary.time),
    ])
  )

/** Zero-FP threshold and its coverage per config. */
export const thresholdTable = (rs: ConfigResult[]): string =>
  table(
    [
      'config',
      'negatives',
      'lowest negative top-1',
      '0-FP threshold (distance <=)',
      'coverage at 0 FP',
      'precision at 0 FP',
    ],
    rs.map((r) => [
      label(r),
      String(r.negatives.n),
      r.negatives.top1Min === null ? 'n/a' : num(r.negatives.top1Min, 2),
      r.zeroFp ? num(r.zeroFp.threshold, 2) : 'n/a',
      r.zeroFp ? pct(r.zeroFp.coverage) : 'n/a',
      r.zeroFp ? pct(r.zeroFp.precision) : 'n/a',
    ])
  )

/** Sweep of one config, thinned to about `rows` lines. */
export const sweepTable = (r: ConfigResult, rows = 10): string => {
  const s = r.sweep
  const step = Math.max(1, Math.ceil(s.length / rows))
  return table(
    [
      'threshold',
      'accepted',
      'correct',
      'coverage',
      'precision',
      'FP',
      'FP rate',
    ],
    s
      .filter((_, i) => i % step === 0 || i === s.length - 1)
      .map((p) => [
        num(p.threshold, 2),
        String(p.accepted),
        String(p.correct),
        pct(p.coverage),
        pct(p.precision),
        String(p.fp),
        pct(p.fpRate),
      ])
  )
}

/** Measured size plus the 500 x 24 episode extrapolation (estimates). */
export const sizeTable = (
  rs: ConfigResult[],
  fullRows: (r: ConfigResult) => number
): string =>
  table(
    [
      'config',
      'rows',
      'bytes',
      'rows / s video',
      'est. rows (500 x 24 eps)',
      'est. size',
      'ns / row',
      'est. scan ms',
    ],
    rs.map((r) => [
      label(r),
      String(r.rows),
      mb(r.bytes),
      num(r.rowsPerSec, 2),
      fullRows(r).toExponential(2),
      `${((fullRows(r) * (r.bytes / Math.max(1, r.rows))) / 1e9).toFixed(2)} GB`,
      num(r.latencyMs.nsPerRow, 0),
      num((fullRows(r) * r.latencyMs.nsPerRow) / 1e6, 0),
    ])
  )
