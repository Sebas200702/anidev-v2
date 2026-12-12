/**
 * Types for the variant probe cache.
 *
 * @module domains/streaming/cache/variant-probe/types
 */
import type { SiblingCandidate } from '../../playlist/quality/types'

/** Stored value: the probed URL it belongs to plus the live siblings. */
export interface VariantProbeEntry {
  /** Media playlist URL the probe started from; a mismatch invalidates it. */
  baseUrl: string
  /** Siblings that answered the probe (empty when none did). */
  siblings: SiblingCandidate[]
}
