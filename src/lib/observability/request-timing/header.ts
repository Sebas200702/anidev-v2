/**
 * `Server-Timing` header formatting.
 *
 * @module lib/observability/request-timing/header
 */
import {
  DURATION_DECIMALS,
  TIMING_METRICS,
  TIMING_UNIT_LABELS,
} from './constants'
import type { RequestTiming, TimingMetric } from './types'

const formatDuration = (ms: number): string => ms.toFixed(DURATION_DECIMALS)

const formatBucketEntry = (
  metric: TimingMetric,
  { ms, count }: RequestTiming[TimingMetric]
): string =>
  `${TIMING_METRICS[metric]};dur=${formatDuration(ms)};desc="${count} ${TIMING_UNIT_LABELS[metric]}"`

/**
 * Builds the header value, e.g. `db;dur=123.4;desc="7 queries", app;dur=310.2`.
 * `db`/`cache` entries are omitted when nothing ran.
 */
export const formatServerTiming = (
  timing: RequestTiming,
  appMs: number
): string => {
  const entries = (['db', 'cache'] as const)
    .filter((metric) => timing[metric].count > 0)
    .map((metric) => formatBucketEntry(metric, timing[metric]))
  entries.push(`${TIMING_METRICS.app};dur=${formatDuration(appMs)}`)
  return entries.join(', ')
}

/** Appends `value` to an existing header value rather than replacing it. */
export const appendServerTiming = (
  existing: string | null,
  value: string
): string => (existing ? `${existing}, ${value}` : value)
