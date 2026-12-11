/**
 * Shapes of the "For you" taste queries.
 *
 * @module domains/music/repositories/for-you/types
 */

/** What a set of seed tracks says about a user's taste, most frequent first. */
export interface TasteProfile {
  artistIds: number[]
  animeIds: number[]
  genreIds: number[]
}

/** Ids whose display names are wanted. */
export interface SeedIds {
  artistIds: number[]
  animeIds: number[]
  genreIds: number[]
}

/** Display names by seed type and id. */
export interface SeedNames {
  artist: Map<number, string>
  genre: Map<number, string>
  anime: Map<number, string>
}
