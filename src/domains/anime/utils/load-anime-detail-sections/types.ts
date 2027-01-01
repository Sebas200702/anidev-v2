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
  /** Page `episodes` holds. */
  episodesPage?: number
  /** Set when `episodes` lists the newest first. */
  episodesOrder?: 'newest'
  characters: AnimeCharacter[] | null
  staff: AnimeStaff[] | null
  media: AnimeMediaItem[] | null
  related: AnimeRelatedCard[] | null
  /** Manga the anime adapts; `null` when none or the lookup failed. */
  sourceManga: { malId: number; title: string } | null
  /** Main path plus branches; empty lists when nothing to show. */
  timeline?: AnimeTimeline
}
