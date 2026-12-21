/**
 * Report section of the banded (multi-index hashing) Hamming lookup (S20c).
 *
 * @module scripts/scene-index/eval-report-banded
 */
import { num, pct, table } from './eval-report-tables'
import type { PgBenchBanded } from './pg-bench-banded-types'

const lat = (l: { p50: number; p95: number }) =>
  `${num(l.p50, l.p50 < 10 ? 1 : 0)} / ${num(l.p95, l.p95 < 10 ? 1 : 0)}`

export const bandedSection = (b: PgBenchBanded | null): string => {
  if (!b) return ''
  const rows = b.tiers.map((t) => [
    t.fps ? `${t.fps} fps` : 'passthrough',
    t.label,
    `${t.rows.toExponential(2)}${t.rows < t.targetRows ? ` (capped from ${t.targetRows.toExponential(2)})` : ''}`,
    `${num(t.tableMB, 0)} + ${num(t.indexMB, 0)}`,
    num(t.buildSec, 0),
    `${num(t.candidates.p50, 0)} / ${num(t.candidates.p95, 0)}`,
    lat(t.banded.cold),
    lat(t.banded.warm),
    lat(t.full.cold),
    lat(t.full.warm),
    `x${num(t.full.warm.p50 / Math.max(t.banded.warm.p50, 0.01), 0)}`,
  ])
  const rec = b.tiers.map((t) => [
    t.fps ? `${t.fps} fps` : 'passthrough',
    t.label,
    String(t.recall.n),
    pct(t.recall.at1),
    pct(t.recall.at10),
    String(t.recall.nGuaranteed),
    pct(t.recall.at1Guaranteed),
    pct(t.recall.at10Guaranteed),
    t.bitmapPlan ? 'BitmapOr' : 'other',
  ])
  return `## Banded Hamming lookup in plain PostgreSQL (S20c, measured, ${b.createdAt.slice(0, 10)})

Prototype, no extension and no new service. pHash and dHash (64 bits each) are cut in
four 16-bit bands each; the eight bands are stored as generated \`smallint\` columns, one
btree each. Candidates = rows equal to the query on **any** band (\`b0 = $3 OR ... OR b7
= $10\`, planned as a BitmapOr of the eight indexes), re-ranked exactly with
\`bit_count\` and \`ORDER BY d, file, pts LIMIT 1000\`. Pigeonhole: two hashes with
combined Hamming distance <= 7 differ in at most 7 of 8 bands, so every pair within 7 bits
is a candidate; farther matches are found only if they happen to share a band.
Scratch tables \`scene_bench_b_*\` (UNLOGGED, dropped at the end).

Method notes. Rows: pilot = the real index at that sampling; "100 / 500 anime (est.)" =
the pilot rows replicated up to the row counts extrapolated in the scan benchmark, each
copy with fresh file ids and a random ~25 % bit-noise mask per hash (combined distance
~32 from the source, so copies are NOT near-duplicates and add no artificial band
collisions; candidate counts at the large tiers assume real frames keep the pilot's band
distribution, an estimate). Queries: real pilot query frames (${b.queries.positives} original
positives, ${b.queries.degraded} degraded positives, ${b.queries.negatives} negatives; pHash/dHash of the fitted frame,
trim off). Latency = p50 / p95 ms of the top-1000 statement; **cold** = first query of
fresh sessions (OS page cache not dropped), **warm** = one pass of all queries on one
session. The full scan is measured on the same table (rows are wider than in the
scan-only benchmark, so it is a few tens of percent slower than the numbers above).
Server settings are the local dev defaults (shared_buffers 128 MB, 2 parallel workers),
so absolute numbers favour a tuned server; the ratio is the finding. The machine (15.9 GB,
other jobs running, load average 8-17) had about 6 GB of OS page cache: once table + indexes
exceed it (3 fps 500 anime: 4.7 GB; passthrough 500 anime: 19 GB) the candidate heap fetches
become random disk reads and the banded speedup shrinks (see the largest tiers).
${b.rowCap ? `Row cap ${b.rowCap.toExponential(2)} (about 40 GB of scratch table + indexes).` : 'No row cap was needed.'}

${table(
  [
    'sampling',
    'tier',
    'rows',
    'table + 8 indexes MB',
    'index build s',
    'candidates p50 / p95',
    'banded cold',
    'banded warm',
    'full scan cold',
    'full scan warm',
    'warm speedup',
  ],
  rows
)}

Recall of the banded answer against the exact full-scan answer (same table, same
queries; a subset of the queries on the largest tiers). **recall@1** = the banded top-1
has the same distance as the full-scan top-1; **recall@10** = share of the full-scan top
10 rows found in the banded top 10. Queries whose true top-1 is <= 7 bits away are
guaranteed to be found; the rest (negatives, heavy degradations) have no near neighbour
to lose.

${table(
  [
    'sampling',
    'tier',
    'queries',
    'recall@1 (all)',
    'recall@10 (all)',
    'queries with top-1 <= 7',
    'recall@1 (<= 7)',
    'recall@10 (<= 7)',
    'plan',
  ],
  rec
)}

Total benchmark time ${num(b.totalSec, 0)} s.
`
}
