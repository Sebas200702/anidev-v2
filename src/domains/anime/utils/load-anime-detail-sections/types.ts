/**
 * Types for the anime detail page section loader.
 *
 * @module domains/anime/utils/load-anime-detail-sections/types
 */
import type {
  AnimeCharacter,
  AnimeEpisodeItem,
  AnimeFullDetails,
  AnimeMediaItem,
  AnimeRelatedCard,
  AnimeStaff,
  AnimeTimeline,
  AnimeWatchOrderEntry,
} from '@anime/types'

/** One page of the episode catalog, as the detail page shows it. */
export interface AnimeEpisodesSection {
  list: AnimeEpisodeItem[]
  /** Episodes in the catalog, past this page too. */
  total: number
}

/** Data behind the detail page; `null` sections failed and stay hidden. */
export interface AnimeDetailSections {
  full: AnimeFullDetails
  episodes: AnimeEpisodesSection | null
  characters: AnimeCharacter[] | null
  staff: AnimeStaff[] | null
  media: AnimeMediaItem[] | null
  related: AnimeRelatedCard[] | null
  /** Franchise sequel/prequel chain; `[]` when standalone or unavailable. */
  watchOrder?: AnimeWatchOrderEntry[]
  /** Main path plus branches; empty lists when nothing to show. */
  timeline?: AnimeTimeline
}
