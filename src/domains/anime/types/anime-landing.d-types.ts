/**
 * Payloads of the anime landing page (`/anime`).
 *
 * @module domains/anime/types/anime-landing
 */

/** One weekly slot of an airing anime, in Japan time. */
export interface AiringSlot {
  malId: number
  title: string
  type: string
  score: number | null
  /** `0` (Sunday) to `6`. */
  day: number
  /** `HH:MM`. */
  time: string
  imageUrl: string
}

/** An episode that airs within a day of the moment the payload was built. */
export interface RecentEpisode {
  malId: number
  title: string
  number: number
  /** `null` when the episode has no title of its own. */
  episodeTitle: string | null
  /** Broadcast instant, epoch ms. */
  at: number
  imageUrl: string
}

/** A genre tile: how many titles it holds and the art behind it. */
export interface LandingGenre {
  name: string
  count: number
  artUrl: string | null
}

export interface LandingFormat {
  name: string
  count: number
}

export interface LandingStudio {
  malId: number
  name: string
  logoUrl: string | null
}

/** Everything `/anime` shows that is not a plain list of cards. */
export interface AnimeLanding {
  airing: AiringSlot[]
  genres: LandingGenre[]
  formats: LandingFormat[]
  studios: LandingStudio[]
  /** Newest first, a day of past and of coming slots. */
  recent: RecentEpisode[]
}

/** Genres and synopsis of one of the season's best-known anime. */
export interface AnimePickFact {
  malId: number
  genres: string[]
  /** Its start only; the card shows two lines. */
  synopsis: string | null
}

/** The anime the landing opens on: the best-known of a season with a banner. */
export interface SeasonFeature {
  malId: number
  title: string
  type: string | null
  episodes: number | null
  studio: string | null
  /** Weekday it airs, `null` when unknown. */
  day: number | null
  bannerUrl: string
  /** Facts of the titles the closing CTA deals. */
  picks?: AnimePickFact[]
}
