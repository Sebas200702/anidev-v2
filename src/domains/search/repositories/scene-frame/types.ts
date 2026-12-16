/**
 * Types of the scene-frame repository.
 *
 * @module domains/search/repositories/scene-frame/types
 */

/** One indexed frame near a query, with its exact combined distance. */
export interface SceneFrameHit {
  animeId: number
  episode: number
  ptsMs: number
  /** `bit_count` of pHash xor + dHash xor, 0-128. */
  distance: number
}

/** Query hashes (unsigned 64-bit, as `@lib/image-hash` computes them). */
export interface FindSceneFramesInput {
  phash: bigint
  dhash: bigint
  /** Rows kept after the exact re-rank. */
  limit: number
}
