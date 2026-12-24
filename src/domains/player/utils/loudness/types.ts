/**
 * Types of loudness normalisation.
 *
 * @module domains/player/utils/loudness/types
 */

/** Kinds of audio whose signal can be measured (trailers are embeds). */
export type NormalizedKind = 'music' | 'anime'

/** A measured level: integrated loudness and the blocks behind it. */
export interface Level {
  lufs: number
  blocks: number
}

/** How one kind is measured. */
export interface LoudnessProfile {
  /** Expected level of something never measured. */
  lufs: number
  /** Weight of the expected level, in blocks. */
  priorBlocks: number
  /** Largest weight of a level measured in an earlier play. */
  storedBlocks: number
  /** Blocks after which the gain is final; never when missing. */
  settledAt?: number
}

/** Integrated loudness over any number of blocks. */
export interface LoudnessMeter {
  /** Adds the K-weighted power of one block. */
  add(power: number): void
  /** Level so far; the starting one before any block. */
  getLufs(): number
  /** Blocks measured that were not silence. */
  getBlocks(): number
}

/** The slice of `Storage` the level store needs. */
export interface LevelStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
