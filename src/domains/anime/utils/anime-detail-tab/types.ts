/**
 * Types of the anime detail-page tabs.
 *
 * @module domains/anime/utils/anime-detail-tab/types
 */
import type { ANIME_DETAIL_TABS } from './constants'

/** One detail-page tab id (`overview`, `characters`, …). */
export type AnimeDetailTab = (typeof ANIME_DETAIL_TABS)[number]

/** One tab bar entry: the tab id and its visible label. */
export interface AnimeDetailTabLink {
  id: AnimeDetailTab
  label: string
}

/** Identifies the anime whose tab URLs are built or matched. */
export interface AnimeTabTarget {
  malId: number
  slug: string
}

/** Head of a list for a summary view. */
export interface ItemSummary<T> {
  shown: T[]
  total: number
  hasMore: boolean
}

/** Detail `tab` payload of the {@link ANIME_TAB_SWAPPED_EVENT} event. */
export interface AnimeTabSwappedDetail {
  tab: AnimeDetailTab
  panel: HTMLElement
}
