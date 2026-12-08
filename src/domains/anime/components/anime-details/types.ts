/**
 * Props contract of the anime detail page composer.
 *
 * @module domains/anime/components/anime-details/types
 */
import type {
  AnimeCharacter,
  AnimeDetails,
  AnimeFullDetails,
  AnimeMediaItem,
  AnimeRelatedCard,
  AnimeStaff,
} from '@anime/types'

/**
 * Everything the detail page renders.
 *
 * @remarks
 * Secondary sources are `null` when their service failed; the composer then
 * hides that section (and its nav link) instead of failing the page.
 * Named slots: `actions` (hero action row) and `aside-extra` (end of aside).
 */
export interface AnimeDetailsProps {
  /** Banner/poster URLs, title, alt text and slug. */
  details: AnimeDetails
  /** Expanded DTO: titles, score, taxonomy, synopsis, relations, music. */
  full: AnimeFullDetails
  characters: AnimeCharacter[] | null
  staff: AnimeStaff[] | null
  media: AnimeMediaItem[] | null
  related: AnimeRelatedCard[] | null
}

/** Inputs that decide which sections render. */
export type DetailSectionInput = Pick<
  AnimeDetailsProps,
  'full' | 'characters' | 'staff' | 'media' | 'related'
>
