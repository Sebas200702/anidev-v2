/**
 * Request of the anime landing loader.
 *
 * @module domains/anime/services/anime-landing-page/types
 */
export interface AnimeLandingRequest {
  now: Date
  season: {
    name: string
    year: number
    week: number
    totalWeeks: number
  }
  seasonParam: string | null
}
