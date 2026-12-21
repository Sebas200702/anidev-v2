/** Summary tables of the baseline (plain text, also pasted into the doc). */
import { percentile, pct } from './stats'
import type { Row, RowLayer } from './types'

const BUCKETS: RowLayer[] = [
  'hash_catalog',
  'hash_learned',
  'trace_moe',
  'animetrace',
  'vision_llm',
]
/** Flash-Lite cost per call (odd/tasks/image-search.md L17: ~$0.54 / 1,000). */
export const GEMINI_USD_PER_CALL = 0.00054

const table = (head: string[], body: string[][]): string =>
  [head, ...body].map((r) => `| ${r.join(' | ')} |`).join('\n')

/** Resolution mix and autonomous coverage per kind plus overall. */
export const mixTable = (rows: Row[]): string => {
  const groups = [...new Set(rows.map((r) => r.kind)), 'ALL']
  const head = [
    'kind',
    'n',
    ...BUCKETS,
    'unresolved',
    'gemini calls',
    'autonomous exact',
    'autonomous franchise',
  ]
  const body = groups.map((k) => {
    const x = rows.filter((r) => k === 'ALL' || r.kind === k)
    const n = x.length
    const auto = x.filter(
      (r) => r.bucket !== 'none' && r.bucket !== 'vision_llm'
    )
    return [
      k,
      String(n),
      ...BUCKETS.map((b) => pct(x.filter((r) => r.bucket === b).length, n)),
      pct(x.filter((r) => r.bucket === 'none').length, n),
      String(x.filter((r) => r.geminiCalled).length),
      pct(auto.filter((r) => r.exact).length, n),
      pct(auto.filter((r) => r.franchise).length, n),
    ]
  })
  return table(head, body)
}

/** Accuracy and latency per resolving layer (overall). */
export const layerTable = (rows: Row[]): string => {
  const head = [
    'layer',
    'n',
    'confident',
    'exact',
    'franchise',
    'p50 ms',
    'p95 ms',
  ]
  const body = [...BUCKETS, 'none' as RowLayer].map((b) => {
    const x = rows.filter((r) => r.bucket === b)
    const ms = x.map((r) => r.ms)
    return [
      b,
      String(x.length),
      pct(x.filter((r) => r.confident).length, x.length),
      pct(x.filter((r) => r.exact).length, x.length),
      pct(x.filter((r) => r.franchise).length, x.length),
      String(percentile(ms, 50)),
      String(percentile(ms, 95)),
    ]
  })
  return table(head, body)
}

/** Full printed summary. */
export const summary = (rows: Row[]): string => {
  const calls = rows.filter((r) => r.geminiCalled).length
  const errors = rows.filter((r) => r.error).length
  const cost = (calls * GEMINI_USD_PER_CALL).toFixed(4)
  return [
    `images: ${rows.length}, errors: ${errors}`,
    '',
    mixTable(rows),
    '',
    layerTable(rows),
    '',
    `Gemini calls: ${calls} (${pct(calls, rows.length)}), est. cost $${cost} at $${GEMINI_USD_PER_CALL}/call (Flash-Lite)`,
  ].join('\n')
}
