/**
 * Types for the detail-page tab bar.
 *
 * @module domains/anime/components/anime-section-nav/types
 */
import type {
  AnimeDetailTab,
  AnimeDetailTabLink,
} from '@anime/utils/anime-detail-tab'

/** Tab ids of the detail page, in nav order. */
export type DetailSectionId = AnimeDetailTab

/** One tab bar entry: the tab id and its visible label. */
export type DetailSection = AnimeDetailTabLink
