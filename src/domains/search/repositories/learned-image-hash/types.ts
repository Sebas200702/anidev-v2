/**
 * Types for the learned-image-hash repository (S14).
 *
 * @module domains/search/repositories/learned-image-hash/types
 */

/** Where a learned entry came from. */
export type LearnedSource =
  | 'llm'
  | 'trace_moe'
  | 'user_confirmed'
  | 'user_corrected'

/** Lifecycle of a learned entry; only `active` rows are served. */
export type LearnedStatus = 'active' | 'rejected' | 'pending'

/** Distinct users that must submit the same correction to activate it. */
export const LEARNED_CORRECTION_QUORUM = 2

/** A learned entry a lookup resolved to. */
export interface LearnedRef {
  id: number
  animeId: number
  source: LearnedSource
  status: LearnedStatus
  userId: string | null
}

/** A perceptual candidate with its Hamming distances to the query. */
export interface LearnedMatchRow extends LearnedRef {
  phashDistance: number
  dhashDistance: number
}

/** Input of the nearest-hash scan (unsigned 64-bit hashes). */
export interface FindNearestLearnedInput {
  phash: bigint
  dhash: bigint
  maxPhashDistance: number
  limit: number
}

/** Hashes of a query image tied to the anime it resolved to. */
export interface LearnedHashes {
  sha256: string
  phash: bigint
  dhash: bigint
  animeId: number
}

/** Entry written by {@link learnedImageHashRepository.record}. */
export interface LearnedEntry extends LearnedHashes {
  source: LearnedSource
  status: LearnedStatus
  userId?: string | null
  confidence?: number | null
  /** Skip the insert when this many automatic rows already exist. */
  capAutomatic?: number
}

/** Input of a user vote (confirmation or correction). */
export interface LearnedVoteInput extends LearnedHashes {
  userId: string
}

/** Input of {@link learnedImageHashRepository.reject}. */
export interface LearnedRejectInput extends LearnedHashes {
  maxPhashDistance: number
  maxDhashDistance: number
}

/** Outcome of a correction vote. */
export interface LearnedCorrectionResult {
  /** The correction reached the quorum and is now served. */
  activated: boolean
}
