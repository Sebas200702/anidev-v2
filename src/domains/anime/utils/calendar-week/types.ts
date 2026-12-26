/**
 * Inputs of the week builder.
 *
 * @module domains/anime/utils/calendar-week/types
 */

/** The stored broadcast columns of an anime. */
export interface WeekSource {
  malId: number
  broadcastDay: string | null
  broadcastTime: string | null
  airedFrom: string | null
  airedTo: string | null
}

export interface AiredEpisode {
  animeId: number
  number: number
  aired: string
}
