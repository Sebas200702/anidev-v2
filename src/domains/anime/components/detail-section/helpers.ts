/**
 * Pure helpers for the detail-page section wrapper.
 *
 * @module domains/anime/components/detail-section/helpers
 */
import {
  ANIME_DETAIL_TABS,
  type AnimeDetailTab,
} from '@anime/utils/anime-detail-tab'

/**
 * The plate number of a section (`Nº 01`), following the tab order.
 *
 * @param id - Section id; sections share their ids with the tabs
 * @returns The two-digit number, or `undefined` when `id` is not a tab
 */
export const getDetailSectionNumber = (id: string): string | undefined => {
  const index = ANIME_DETAIL_TABS.indexOf(id as AnimeDetailTab)
  if (index < 0) return undefined
  return String(index + 1).padStart(2, '0')
}
