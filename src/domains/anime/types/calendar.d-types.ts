/**
 * Payloads of `/calendar`.
 *
 * @module domains/anime/types/calendar
 */
import type { PremierePrecision } from '@utils/premiere-date'

/** One episode slot on a Japanese date. */
export interface CalendarEpisode {
  malId: number
  title: string
  score: number | null
  studio: string | null
  genres: string[]
  posterUrl: string
  /** Banner behind the card, or the poster when there is none. */
  artUrl: string
  /** Date in Japan, `YYYY-MM-DD`. */
  date: string
  /** Minutes after midnight in Japan; `null` when no hour is known. */
  minutes: number | null
  /** Number of the episode aired that date; `null` when unknown. */
  episode: number | null
  /** Total episodes; `null` when unknown or contradicted by the schedule. */
  episodes: number | null
}

/** A season title as the season list draws it. */
export interface CalendarSeasonAnime {
  malId: number
  title: string
  type: string | null
  score: number | null
  members: number | null
  studio: string | null
  genres: string[]
  posterUrl: string
  artUrl: string
  /** Premiere date, `YYYY-MM-DD`; `null` is shown as "TBA". */
  airedFrom: string | null
  /** How much of `airedFrom` is confirmed; `null` without a date. */
  precision: PremierePrecision | null
  /** Broadcast weekday in Japan, `0` (Sunday) to `6`. */
  day: number | null
  minutes: number | null
  synopsis: string | null
}

/** Titles per season of a year, music videos excluded. */
export interface CalendarSeasonCounts {
  winter: number
  spring: number
  summer: number
  fall: number
}
