/**
 * Report sections of the frame filter (S20a): why negatives match at
 * distance 0, and the same evaluation with the filter off vs on.
 *
 * @module scripts/scene-index/eval-report-filter
 */
import type { DiagnosedNegative } from './eval-diagnose'
import { FILTER_DEFAULTS } from './eval-filter'
import { label, num, pct, table } from './eval-report-tables'
import type { ConfigResult } from './eval-run'

const CAUSES = ['low-information', 'shared', 'similar-art', 'other'] as const

const diagnosisTables = (rows: DiagnosedNegative[]): string => {
  const configs = [...new Set(rows.map((r) => r.config))]
  const counts = table(
    ['config', 'accepted negatives', ...CAUSES],
    configs.map((c) => {
      const mine = rows.filter((r) => r.config === c)
      return [
        `\`${c}\``,
        String(mine.length),
        ...CAUSES.map((k) => String(mine.filter((r) => r.cause === k).length)),
      ]
    })
  )
  const detail = table(
    [
      'config',
      'negative',
      'dist',
      'matched anime / ep / pts s',
      'AC flatness',
      'anime sharing it',
      'shared flag',
      'query low-info',
      'cause',
    ],
    rows
      .slice(0, 40)
      .map((r) => [
        `\`${r.config.split('|fps')[0]}${r.config.endsWith('cut') ? ' cut' : ''}\``,
        `${r.query}${r.hard ? ' (hard)' : ''}`,
        num(r.distance, 1),
        `${r.malId} / ${r.episode} / ${(r.ptsMs / 1000).toFixed(1)}`,
        String(r.flatness),
        String(r.sharedAnime),
        r.sharedFlag ? 'yes' : 'no',
        r.queryLow ? 'yes' : 'no',
        r.cause,
      ])
  )
  return `${counts}\n\nEvery accepted negative (first 40 rows):\n\n${detail}`
}

const idOf = (r: ConfigResult) => r.config.id.replace(/\|filter=.*$/, '')

const compareRow = (r: ConfigResult): string[] => {
  const rej = r.rejected ?? { positives: 0, negatives: 0 }
  const covAll = r.zeroFp
    ? (r.zeroFp.coverage * (r.positives.n - rej.positives)) / r.positives.n
    : null
  return [
    label(r),
    String(r.rows),
    pct(r.positives.anime),
    pct(r.secondary.anime),
    pct(r.positives.time),
    `${r.negativeSplit.random.fp}/${r.negativeSplit.random.n}`,
    `${r.negativeSplit.hard.fp}/${r.negativeSplit.hard.n}`,
    r.negatives.top1Min === null ? 'n/a' : num(r.negatives.top1Min, 1),
    r.zeroFp && r.zeroFp.threshold >= 0 ? num(r.zeroFp.threshold, 1) : 'none',
    pct(covAll),
    `${rej.positives} / ${rej.negatives}`,
  ]
}

/** Diagnosis of the accepted negatives plus the filter before/after table. */
export const filterSection = (
  rs: ConfigResult[],
  diagnosis: DiagnosedNegative[] | undefined
): string => {
  const filtered = rs.filter(
    (r) => r.config.filter && r.config.filter !== 'off'
  )
  if (filtered.length === 0 && !diagnosis?.length) return ''
  const groups = [...new Set(filtered.map(idOf))]
  const rows = groups.flatMap((g) =>
    rs
      .filter((r) => idOf(r) === g)
      .sort(
        (a, b) =>
          ['off', 'index', 'full'].indexOf(a.config.filter ?? 'off') -
          ['off', 'index', 'full'].indexOf(b.config.filter ?? 'off')
      )
      .map(compareRow)
  )
  const stats = filtered.find((r) => r.filterStats)?.filterStats
  const o = FILTER_DEFAULTS
  return `## Non-discriminative frames and the filter (S20a)

### Diagnosis: negatives accepted at the operating threshold

Operating threshold = distance accepting 95 % of the correct original positives of that
config. For each negative accepted there, the matched index row (top-1 frame) is
inspected: its Color Layout AC flatness (sum of the 30 AC deviations from the neutral
value; 0 = solid colour, so black / white / fades), how many distinct anime hold the same
descriptor value, whether the shared-frame pass flags it, and whether the query itself is
near-uniform (\`computeQueryHashes().lowInformation\`). Causes, most specific first:
low-information (query near-uniform or matched frame flat <= ${o.maxFlatness}), shared across
anime (same value in >= 2 anime or within radius ${o.radius}), similar art (distance > 0, none of
the above), other.

${diagnosis?.length ? diagnosisTables(diagnosis) : 'No negative is accepted at the operating thresholds.'}

### Filter

- **Index time** (\`src/lib/scene-fingerprint/flat-frame.ts\`, \`shared-frames.ts\`; applied by
  \`eval-filter.ts\`): drop a frame when its Color Layout AC flatness is <= ${o.maxFlatness}
  (solid / near-solid) or when its pHash+dHash (128 bits) lies within Hamming radius
  ${o.radius} of a frame of ${o.minGroups - 1} other anime at least (exact multi-index hashing over
  eight 16-bit bands, so no all-pairs scan).
- **Query time** (\`filter full\`): a near-uniform query (\`lowInformation\`) is rejected, not searched.
${stats ? `- Removed rows (passthrough index): ${stats.rows} -> ${stats.kept} kept; flat ${stats.flat}, shared ${stats.shared}, both ${stats.both} (${((1 - stats.kept / stats.rows) * 100).toFixed(2)} % of the rows).` : ''}

Same queries, same thresholds rule (95 % of correct positives), filter \`off\` vs \`index\` vs
\`full\`. Rejected queries count as misses in the top-1 columns and are left out of the
threshold analysis; "0-FP coverage" is over all positives, rejected ones included.
\`FP\` columns are at the operating threshold (random / hard negatives accepted).

${table(
  [
    'config',
    'rows',
    'top-1 anime',
    'secondary anime',
    '±5 s',
    'random FP',
    'hard FP',
    'lowest negative top-1',
    '0-FP threshold',
    '0-FP coverage',
    'rejected pos / neg',
  ],
  rows
)}
`
}
