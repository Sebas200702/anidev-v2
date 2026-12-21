/**
 * Types of the scene-frame repository.
 *
 * @module domains/search/repositories/scene-frame/types
 */

/** Theme kind of a tagged frame. */
export type SceneSegment = 'op' | 'ed'

/** One indexed frame near a query, with its exact combined distance. */
export interface SceneFrameHit {
  animeId: number
  episode: number
  ptsMs: number
  /** `bit_count` of pHash xor + dHash xor, 0-128. */
  distance: number
  /** `op` / `ed` for an opening / ending frame (S22); absent otherwise. */
  segment?: SceneSegment
}

/** Query hashes (unsigned 64-bit, as `@lib/image-hash` computes them). */
export interface FindSceneFramesInput {
  phash: bigint
  dhash: bigint
  /** Rows kept after the exact re-rank. */
  limit: number
}

/** Indexed hashes of one frame, unsigned 16-digit hex (JSON-safe). */
export interface EpisodeFrameHashes {
  ptsMs: number
  phash: string
  dhash: string
}

/** One indexed non-adult anime with its first indexed episodes (dev lab). */
export interface IndexedAnimeEntry {
  animeId: number
  title: string
  episodes: number[]
}
