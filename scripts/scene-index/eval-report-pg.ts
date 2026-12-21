/**
 * Report section of the Postgres `bit_count` scan benchmark.
 *
 * @module scripts/scene-index/eval-report-pg
 */
import { num, table } from './eval-report-tables'
import type { PgBench } from './pg-bench-types'

const lat = (l: { p50: number; p95: number }) =>
  `${num(l.p50, 0)} / ${num(l.p95, 0)}`

export const pgSection = (b: PgBench | null): string => {
  if (!b) return ''
  const rows = b.tiers.flatMap((t) =>
    t.runs.map((r) => [
      t.label,
      `${t.fps}`,
      `${t.rows.toExponential(2)}${t.rows < t.targetRows ? ` (capped from ${t.targetRows.toExponential(2)})` : ''}`,
      num(t.tableMB, 0),
      r.workers === 0
        ? '0'
        : `${r.workers}${r.parallelPlan ? '' : ' (plan: serial)'}`,
      lat(r.cold),
      lat(r.warm),
    ])
  )
  return `## Postgres benchmark (measured, ${b.createdAt.slice(0, 10)})

Scratch table \`scene_bench_*\` (UNLOGGED, \`file int, pts int, phash bigint, dhash bigint\`,
dropped at the end; no app table touched). Query: \`ORDER BY bit_count((phash # $1)::bit(64))
+ bit_count((dhash # $2)::bit(64)) LIMIT 1000\` (full scan, top-1000 heap sort), ${b.queries}
real pilot query hashes. Pilot rows come from the index; larger tiers replicate those rows
with 1-2 flipped bits per hash up to the extrapolated row counts${b.rowCap ? ` (cap ${b.rowCap.toExponential(2)} rows)` : ''}.
Server: ${b.server.version}, shared_buffers ${b.server.sharedBuffers}, default
\`max_parallel_workers_per_gather\` ${b.server.defaultWorkers}, ${b.server.cpus} CPUs.
Latencies are p50 / p95 in ms. **Cold** = first query of a fresh session, repeated over
fresh sessions; the OS page cache was NOT dropped (that needs root or a container
restart), so it is "cold session", not "cold disk". **Warm** = repeated queries on one session.

${table(
  [
    'tier',
    'fps',
    'rows',
    'table MB',
    'workers/gather',
    'cold p50 / p95',
    'warm p50 / p95',
  ],
  rows
)}

Total benchmark time ${num(b.totalSec, 0)} s.
`
}
