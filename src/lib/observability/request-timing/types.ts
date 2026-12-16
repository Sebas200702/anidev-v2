/**
 * Types for the request timing unit.
 *
 * @module lib/observability/request-timing/types
 */
import type { TIMING_METRICS } from './constants'

/** Metrics accumulated during a request (`app` is measured by the middleware). */
export type TimingMetric = Exclude<keyof typeof TIMING_METRICS, 'app'>

/** Total wall time and number of operations for one metric. */
export interface TimingBucket {
  ms: number
  count: number
}

/** Per-request accumulator. */
export type RequestTiming = Record<TimingMetric, TimingBucket> & {
  /** `performance.now()` at middleware entry, the origin of the `app` entry. */
  startedAt: number
}
