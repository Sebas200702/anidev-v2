/**
 * Report sections of the 100-anime pilot: degraded query variants, the
 * fps x descriptor grid and the random vs hard negative split.
 *
 * @module scripts/scene-index/eval-report-extra
 */
import { COMBO_DESCRIPTORS } from './eval-configs'
import type { DatasetSummary } from './eval-dataset'
import { num, pct, table } from './eval-report-tables'
import type { ConfigResult } from './eval-run'

const label = (r: ConfigResult): string =>
  `${r.config.desc}, ${r.config.fps === null ? 'passthrough' : `${r.config.fps} fps`}`

/** Config rows searched with every variant (`byVariant` has more than `original`). */
const degradedRows = (rs: ConfigResult[]) =>
  rs.filter((r) => Object.keys(r.byVariant ?? {}).length > 1)

const variantTable = (
  rs: ConfigResult[],
  names: string[],
  pick: (r: ConfigResult, v: string) => number | undefined
): string =>
  table(
    ['config', ...names],
    rs.map((r) => [label(r), ...names.map((v) => pct(pick(r, v)))])
  )

/** Accuracy per query variant, overall and per positive source. */
export const variantSections = (rs: ConfigResult[]): string => {
  const rows = degradedRows(rs)
  if (rows.length === 0) return ''
  const names = Object.keys(rows[0].byVariant)
  const n = rows[0].byVariant.original?.all
  const t = (title: string, pick: Parameters<typeof variantTable>[2]) =>
    `${title}\n\n${variantTable(rows, names, pick)}`
  return `## Degraded query variants (top-1 anime)

Every positive frame is also searched as: JPEG q60, 50 % resize, 90 % center crop,
4:3 letterbox (black bars) and a white subtitle band (bottom 12 %). Only the rows
below run all variants (trim \`cut\`); n per variant = ${n?.n ?? 'n/a'} positives
(in-pass ${n?.n ? rows[0].byVariant.original.inPass.n : 'n/a'}, secondary ${rows[0].byVariant.original?.secondary.n ?? 'n/a'}).

${t('All positives:', (r, v) => r.byVariant[v]?.all.anime)}

${t('In-pass positives (frame is in the index):', (r, v) => r.byVariant[v]?.inPass.anime)}

${t('Secondary-provider positives (different encode, the realistic case):', (r, v) => r.byVariant[v]?.secondary.anime)}

${t('Top-1 within +-5 s of the true time, all positives:', (r, v) => r.byVariant[v]?.all.time)}
`
}

/** The fps x descriptor grid at trim `cut`, with full-index estimates. */
export const comboSection = (
  rs: ConfigResult[],
  fullRows: (r: ConfigResult) => number
): string => {
  const grid = COMBO_DESCRIPTORS.flatMap((desc) =>
    [null, 1, 3].map((fps) =>
      rs.find(
        (r) =>
          r.config.desc === desc &&
          r.config.fps === fps &&
          r.config.trim === 'cut'
      )
    )
  ).filter((r): r is ConfigResult => !!r)
  return `## fps x descriptor (trim cut)

${table(
  [
    'config',
    'rows',
    'top-1 anime',
    'secondary anime',
    '±5 s',
    'coverage at 0 FP',
    'est. rows (500 anime)',
    'est. size',
  ],
  grid.map((r) => [
    label(r),
    String(r.rows),
    pct(r.positives.anime),
    pct(r.secondary.anime),
    pct(r.positives.time),
    r.zeroFp ? pct(r.zeroFp.coverage) : 'n/a',
    fullRows(r).toExponential(2),
    `${((fullRows(r) * (r.bytes / Math.max(1, r.rows))) / 1e9).toFixed(2)} GB`,
  ])
)}
`
}

/** False positives split into random and same-franchise negatives. */
export const negativeSection = (
  rs: ConfigResult[],
  d: DatasetSummary
): string => {
  const rows = rs.filter(
    (r) => r.negativeSplit && r.operatingThreshold !== null
  )
  if (rows.length === 0) return ''
  const rate = (s: { fp: number; n: number; fpRate: number | null }) =>
    s.n ? `${s.fp}/${s.n} (${pct(s.fpRate)})` : 'n/a'
  return `## False positives: random vs hard negatives

Operating point per config: the distance that accepts 95 % of the correctly answered
original positives. Negatives: ${d.negatives - (d.negativesHard ?? 0)} random, ${d.negativesHard ?? 0} hard
(not indexed, same franchise as an indexed anime; ${d.negativeAnimeHard ?? 0} anime). "Related answer" =
the top-1 anime of a hard negative is the indexed anime it is tied to (any distance;
in brackets: also accepted, i.e. a confident wrong answer).

${table(
  [
    'config',
    'threshold',
    'random FP',
    'lowest random top-1',
    'hard FP',
    'lowest hard top-1',
    'hard: related answer',
  ],
  rows.map((r) => {
    const { random, hard } = r.negativeSplit
    return [
      `${label(r)}, trim ${r.config.trim}`,
      num(r.operatingThreshold as number, 2),
      rate(random),
      random.top1Min === null ? 'n/a' : num(random.top1Min, 2),
      rate(hard),
      hard.top1Min === null ? 'n/a' : num(hard.top1Min, 2),
      hard.n
        ? `${hard.relatedAnswer}/${hard.n} [${hard.relatedAccepted}]`
        : 'n/a',
    ]
  })
)}
`
}
