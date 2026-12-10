/**
 * Top result of a search page: the first card plus its preview extras.
 *
 * @module domains/search/services/search-page/featured
 */
import type { CatalogRequestType } from '@search/mappers/catalog-request'
import { searchPreviewService } from '@search/services/search-preview'
import { toQuickRows } from '@shared/components/quick-search/rows'
import { logger } from '@utils/logger-util'
import type { FeaturedResult } from './types'

/** Record id a quick-search row id (`anime-52991`) points at. */
const recordIdOf = (rowId: string): number =>
  Number(rowId.slice(rowId.lastIndexOf('-') + 1))

/**
 * The first card of `list` and its preview, for the top result card.
 *
 * @remarks
 * Best effort: the preview is cached per record, and when it is missing or
 * the lookup fails the card still renders from the card's own fields.
 *
 * @returns `undefined` for an empty list
 */
export const getFeaturedResult = async (
  type: CatalogRequestType,
  list: readonly unknown[]
): Promise<FeaturedResult | undefined> => {
  const [card] = list
  if (!card) return undefined
  const [row] = toQuickRows(type, [card])
  const id = row ? recordIdOf(row.id) : Number.NaN
  if (!Number.isSafeInteger(id) || id <= 0) return { type, card }
  try {
    const { value } = await searchPreviewService.getPreview({ type, id })
    return { type, card, preview: value }
  } catch (error) {
    logger.warn({ error, type, id }, '[search-page] top result preview failed')
    return { type, card }
  }
}
