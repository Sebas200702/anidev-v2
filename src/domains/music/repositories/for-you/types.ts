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
