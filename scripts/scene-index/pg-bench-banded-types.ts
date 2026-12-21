/**
 * Result shape of `pg-bench-banded.ts`, shared with the report renderer.
 *
 * @module scripts/scene-index/pg-bench-banded-types
 */
import type { Latency } from './pg-bench-types'

/** Agreement of the banded answer with the full scan, over the sampled queries. */
export interface BandedRecall {
  /** Queries compared. */
  n: number
  /** Banded top-1 distance equals the full-scan top-1 distance. */
  at1: number
  /** Share of the full-scan top 10 found in the banded top 10. */
  at10: number
  /** Subset whose full-scan top-1 distance is <= 7 (pigeonhole guarantees a hit). */
  nGuaranteed: number
  at1Guaranteed: number
  at10Guaranteed: number
}

export interface BandedTier {
  label: string
  fps: number
  rows: number
  /** Rows the extrapolation asked for; differs from `rows` when capped. */
  targetRows: number
  tableMB: number
  /** Sum of the eight band indexes. */
  indexMB: number
  loadSec: number
  /** Time to create the eight btree indexes. */
  buildSec: number
  /** Rows sharing at least one band with the query. */
  candidates: { p50: number; p95: number; max: number }
  /** The planner used a BitmapOr of the band indexes (not a seq scan). */
  bitmapPlan: boolean
  banded: { cold: Latency; warm: Latency }
  full: { cold: Latency; warm: Latency }
  recall: BandedRecall
}

export interface PgBenchBanded {
  createdAt: string
  /** Sampled queries: original positives / degraded positives / negatives. */
  queries: { positives: number; degraded: number; negatives: number }
  /** Row cap applied (null = none). */
  rowCap: number | null
  totalSec: number
  tiers: BandedTier[]
}
