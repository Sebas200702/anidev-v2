/**
 * Pure helpers for the detail-page section wrapper.
 *
 * @module domains/anime/components/detail-section/helpers
 */
import type { AnimeDetailTab } from '@anime/utils/anime-detail-tab'
import { DETAIL_SECTION_JAPANESE } from './constants'

/**
 * The japanese name of a section, drawn behind its heading.
 *
 * @param id - Section id; sections share their ids with the tabs
 * @returns The name, or `undefined` when `id` is not a tab
 */
export const getDetailSectionJapanese = (id: string): string | undefined =>
  Object.hasOwn(DETAIL_SECTION_JAPANESE, id)
    ? DETAIL_SECTION_JAPANESE[id as keyof typeof DETAIL_SECTION_JAPANESE]
    : undefined
