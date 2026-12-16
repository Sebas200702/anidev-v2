/**
 * Types of loudness normalisation.
 *
 * @module domains/player/utils/loudness/types
 */

/** Running RMS over many sample blocks. */
export interface RmsMeter {
  add(samples: ArrayLike<number> & Iterable<number>): void
  getRms(): number
  getSampleCount(): number
}

/** The slice of `Storage` the gain store needs. */
export interface GainStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
