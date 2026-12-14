/**
 * Constants for the request timing unit.
 *
 * @module lib/observability/request-timing/constants
 */

/** Metric names, reused verbatim as `Server-Timing` entry names. */
export const TIMING_METRICS = {
  db: 'db',
  cache: 'cache',
  app: 'app',
} as const

/** Response header carrying the timing breakdown. */
export const SERVER_TIMING_HEADER = 'Server-Timing'

/** Noun used in the `desc` of each metric (`"7 queries"`, `"12 ops"`). */
export const TIMING_UNIT_LABELS = {
  db: 'queries',
  cache: 'ops',
} as const

/** Decimal places kept in `dur` values. */
export const DURATION_DECIMALS = 1

/**
 * Path prefixes that never get `Server-Timing`: query/op counts on credential
 * and account routes could distinguish known from unknown emails.
 */
export const SERVER_TIMING_EXCLUDED_PREFIXES = [
  '/api/auth/',
  '/api/user/',
] as const
