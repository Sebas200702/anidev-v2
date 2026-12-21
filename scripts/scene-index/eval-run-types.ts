/**
 * Result of one evaluated configuration.
 *
 * @module scripts/scene-index/eval-run-types
 */
import type { SweepPoint } from '@lib/scene-fingerprint/search-metrics'
import type { EvalConfig } from './eval-configs'
import type { FilterStats } from './eval-filter'
import type { NegativeSplit } from './eval-negatives'
import type { Rates, VariantRates } from './eval-rates'

export type { Rates }

export interface ConfigResult {
  config: EvalConfig
  rows: number
  bytes: number
  /** Index rows per second of indexed video. */
  rowsPerSec: number
  positives: Rates
  inPass: Rates
  secondary: Rates
  negatives: { n: number; top1Min: number | null }
  /** Low-information queries the `full` filter rejects (not searched). */
  rejected: { positives: number; negatives: number }
  /** Rows the index-time filter removed (filter configs only). */
  filterStats?: FilterStats
  /** Distance accepting 95 % of the correct original positives. */
  operatingThreshold: number | null
  negativeSplit: NegativeSplit
  /** Per query variant; only `original` unless the config is `degraded`. */
  byVariant: Record<string, VariantRates>
  sweep: SweepPoint[]
  zeroFp: SweepPoint | null
  latencyMs: { p50: number; p95: number; nsPerRow: number }
}
