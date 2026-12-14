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
  AnimeWatchOrderEntry,
} from '@anime/types'
import type { AnimeDetailTab } from '@anime/utils/anime-detail-tab'
import type { AnimeEpisodesSection } from '@anime/utils/load-anime-detail-sections'

/**
 * Everything the detail page renders.
 *
 * @remarks
 * Secondary sources are `null` when their service failed; the composer then
 * hides that section (and its nav link) instead of failing the page.
 * Named slot: `actions` (hero action row).
 */
export interface AnimeDetailsProps {
  /** Banner/poster URLs, title, alt text and slug. */
  details: AnimeDetails
  /** Expanded DTO: titles, score, taxonomy, synopsis, relations, music. */
  full: AnimeFullDetails
  episodes: AnimeEpisodesSection | null
  characters: AnimeCharacter[] | null
  staff: AnimeStaff[] | null
  media: AnimeMediaItem[] | null
  related: AnimeRelatedCard[] | null
  /**
   * Franchise sequel/prequel chain, shown atop the aside on every tab;
   * omitted or `[]` hides it.
   */
  watchOrder?: AnimeWatchOrderEntry[]
  /** Manga page this anime adapts, when the catalog knows it. */
  sourceMangaHref?: string
  /** Active tab; defaults to `overview` (the summary). */
  tab?: AnimeDetailTab
}

/** What one tab panel renders: the page data minus the shell slots. */
export type AnimeDetailPanelProps = Omit<
  AnimeDetailsProps,
  'tab' | 'watchOrder'
> & {
  tab: AnimeDetailTab
}

/** Inputs that decide which sections render. */
export type DetailSectionInput = Pick<
  AnimeDetailsProps,
  'full' | 'episodes' | 'characters' | 'staff' | 'media' | 'related'
>
