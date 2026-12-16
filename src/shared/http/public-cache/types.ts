/**
 * Types of the public-cache unit.
 *
 * @module shared/http/public-cache/types
 */
import type { PUBLIC_CACHE_PROFILES } from './constants'

/** Name of a profile in `PUBLIC_CACHE_PROFILES`. */
export type PublicCacheProfileName = keyof typeof PUBLIC_CACHE_PROFILES

/** Browser / edge / stale-while-revalidate windows, in seconds. */
export interface PublicCacheProfile {
  readonly browser: number
  readonly edge: number
  readonly swr: number
}
