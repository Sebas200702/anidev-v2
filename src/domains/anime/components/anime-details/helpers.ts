/**
 * Section derivation for the anime detail page.
 *
 * @module domains/anime/components/anime-details/helpers
 * @remarks
 * One rule decides both whether a tab exists and whether the tab bar links to
 * it, so the bar never points at an empty tab (a failed or empty source hides
 * its tab). Overview always exists: it is the bare detail URL.
 */
import { getAvailableTabs } from '@anime/utils/anime-detail-tab'
import type { DetailSection } from '@anime/components/anime-section-nav/types'
import type { DetailSectionInput } from './types'

/**
 * Lists the tabs the detail page offers, in nav order.
 *
 * @param input - Full details plus the secondary sources (`null` = failed)
 * @returns `{ id, label }` per available tab
 *
 * @example
 * ```typescript
 * getDetailSections({ full, characters: null, staff, media, related })
 * // → [{ id: 'overview', … }, { id: 'staff', … }, …]
 * ```
 */
export const getDetailSections = (input: DetailSectionInput): DetailSection[] =>
  getAvailableTabs(input)
