import type { HashMatchRow } from '../../src/domains/search/repositories/image-hash'

/** One catalog image used as a query source. */
export interface Sample {
  group: string
  mediaId: number | null
  animeId: number
  src: string
  mediaType: string
  /** Indexed (unsigned) hashes of the true row; null for negatives. */
  phash: bigint | null
  dhash: bigint | null
  file: string
}

/** Outcome of one query image through the real decision path. */
export interface QueryResult {
  group: string
  variant: string
  src: string
  mediaType: string
  /** Anime the query image belongs to (negatives: not indexed itself). */
  trueAnime: number
  /** Nearest rows within pHash <= SWEEP_MAX (same query as production). */
  rows: HashMatchRow[]
  /** Distance of the variant hashes to the true media row (positives). */
  truePhash: number | null
  trueDhash: number | null
  /** `hashStep` outcome with the provisional thresholds. */
  matchType: 'exact_match' | 'perceptual_match' | null
  hitAnime: number | null
  /** Raw hashes (hex) for offline pair statistics. */
  phashHex: string
  dhashHex: string
  sha256: string
}

/** Largest pHash radius fetched for the offline sweep. */
export const SWEEP_MAX = 14
