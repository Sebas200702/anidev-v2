/**
 * Types for the image-hash repository.
 *
 * @module domains/search/repositories/image-hash/types
 */

/** A catalog image a hash lookup resolved to. */
export interface HashMediaRef {
  mediaId: number
  animeId: number
  mediaType: string
}

/** A perceptual candidate with its Hamming distances to the query. */
export interface HashMatchRow extends HashMediaRef {
  phashDistance: number
  dhashDistance: number
}

/** Input of the nearest-hash scan (unsigned 64-bit hashes). */
export interface FindNearestInput {
  phash: bigint
  dhash: bigint
  maxPhashDistance: number
  limit: number
}
