/**
 * Row types of the studio statistics repository.
 *
 * @module domains/producer/repositories/producer-studio-stats/types
 */

/** Aggregates over the anime a studio is credited on. */
export type StudioSummaryRow = {
  anime: number
  /** Mean MAL score of the scored anime, `null` when none is scored. */
  avgScore: number | null
  firstYear: number | null
  lastYear: number | null
}

/** A genre and the number of studio anime tagged with it. */
export type GenreCountRow = {
  name: string
  count: number
}
