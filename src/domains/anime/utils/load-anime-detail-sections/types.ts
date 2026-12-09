/**
 * Types for the anime detail page section loader.
 *
 * @module domains/anime/utils/load-anime-detail-sections/types
 */
import type {
  AnimeCharacter,
  AnimeFullDetails,
  AnimeMediaItem,
  AnimeRelatedCard,
  AnimeStaff,
} from '@anime/types'

/** Data behind the detail page; `null` sections failed and stay hidden. */
export interface AnimeDetailSections {
  full: AnimeFullDetails
  characters: AnimeCharacter[] | null
  staff: AnimeStaff[] | null
  media: AnimeMediaItem[] | null
  related: AnimeRelatedCard[] | null
}
