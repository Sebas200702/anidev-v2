/**
 * Types of the episode release rule.
 *
 * @module domains/anime/utils/episode-release/types
 */

/** When an episode can be played; `null` in a payload means no restriction. */
export interface EpisodeRelease {
  /** ISO instant; `null` when no date is known (still unreleased). */
  airsAt: string | null
  /** Computed from the weekly slot, never to be read as confirmed. */
  isEstimated: boolean
  /** `false` when only the month or year of `airsAt` means anything. */
  isDayKnown: boolean
  /** `false` when the hour of `airsAt` is only Japan's midnight. */
  isTimeKnown: boolean
}

/** What the rule needs to know about the anime. Dates are `YYYY-MM-DD`. */
export interface EpisodeReleaseFacts {
  status: string | null
  broadcastDay: string | null
  /** Japan time. */
  broadcastTime: string | null
  airedFrom: string | null
  airedTo: string | null
  /** Announced episode total; missing or 0 when unknown. */
  episodes?: number | null
}

/** An episode with the air date stored on it, if any. */
export interface EpisodeAirDate {
  number: number
  aired: string | null
}

export interface DatedEpisode extends EpisodeAirDate {
  aired: string
}

/** Everything about one anime that dates its episodes. */
export interface EpisodeReleaseContext {
  facts: EpisodeReleaseFacts
  /** The last episode already dated in the past plus every later date. */
  dated: DatedEpisode[]
}
