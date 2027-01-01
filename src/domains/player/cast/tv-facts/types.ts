/**
 * What the sender knows besides the catalog.
 *
 * @module domains/player/cast/tv-facts/types
 */
import type { TvEpisode } from '@player/cast/protocol'

export interface TvContext {
  fetchImpl?: typeof fetch
  /** Audio, subtitles, quality and skip preferences, ready to show. */
  chips: string[]
  next?: TvEpisode['next']
}

/** The fields read from `/api/anime/:id/full`. */
export interface AnimeFacts {
  title?: string
  year?: number | null
  score?: number | null
  synopsis?: string | null
  genres?: { name: string }[]
  media?: unknown
}
