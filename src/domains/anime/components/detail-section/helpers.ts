/**
 * Pure helpers for the detail-page section wrapper.
 *
 * @module domains/anime/components/detail-section/helpers
 */
import { DETAIL_SECTION_JAPANESE, type DetailSectionKey } from './constants'

/**
 * The japanese name of a section, drawn behind its heading.
 *
 * @param id - Section id; sections share their ids with the tabs
 * @returns The name, or `undefined` when `id` is not a tab
 */
export const getDetailSectionJapanese = (id: string): string | undefined =>
  Object.hasOwn(DETAIL_SECTION_JAPANESE, id)
    ? DETAIL_SECTION_JAPANESE[id as DetailSectionKey]
    : undefined
