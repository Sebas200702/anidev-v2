/**
 * Result shape of `pg-bench.ts`, shared with the report renderer.
 *
 * @module scripts/scene-index/pg-bench-types
 */

/** Latency percentiles of one series of runs, in ms. */
export interface Latency {
  n: number
  p50: number
  p95: number
}

/** One scan configuration on one table size. */
export interface PgRun {
  /** `max_parallel_workers_per_gather` of the session. */
  workers: number
  /** Fresh sessions, first query each (page cache NOT dropped). */
  cold: Latency
  /** Repeated queries on a warm session. */
  warm: Latency
  /** The plan used a Gather node (parallel scan). */
  parallelPlan: boolean
}

export interface PgTier {
  label: string
  fps: number
  rows: number
  /** Rows the extrapolation asked for; differs from `rows` when capped. */
  targetRows: number
  tableMB: number
  loadSec: number
  runs: PgRun[]
}

export interface PgBench {
  createdAt: string
  server: {
    version: string
    sharedBuffers: string
    defaultWorkers: number
    cpus: number
  }
  /** Distinct query hashes used per series. */
  queries: number
  /** Row cap applied to extrapolated tiers (null = none). */
  rowCap: number | null
  totalSec: number
  tiers: PgTier[]
}
