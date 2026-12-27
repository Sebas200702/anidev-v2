/**
 * Search-only enrichment of a page of catalog cards.
 *
 * @module domains/search/services/catalog-search/enrich/enrich
 */
import { searchEnrichmentRepository as repository } from '@search/repositories/search-enrichment'
import { logger } from '@utils/logger-util'
import type {
  CatalogSearchCardsPage,
  CatalogSearchResult,
} from '@search/types/catalog-search-service-types'
import {
  mergeAnimeCard,
  mergeArtistCard,
  mergeCharacterCard,
  mergeMangaCard,
  mergeStaffCard,
} from '@search/mappers/search-enrichment'

/** How one catalog loads and merges its enrichment rows. */
type Enricher<Card, Row, Out> = {
  type: CatalogSearchCardsPage['type']
  cardId: (card: Card) => number
  rowId: (row: Row) => number
  load: (ids: number[]) => Promise<Row[]>
  merge: (card: Card, row: Row | undefined) => Out
}

/**
 * Loads the rows of the whole page with **one** query and merges them by id.
 *
 * @remarks
 * The fields are secondary: when the query fails the failure is logged and
 * every card keeps its empty defaults, so the search itself still answers.
 */
const enrichList = async <Card, Row, Out>(
  list: Card[],
  { type, cardId, rowId, load, merge }: Enricher<Card, Row, Out>
): Promise<Out[]> => {
  const ids = list.map(cardId)
  let rows: Row[] = []
  if (ids.length > 0) {
    try {
      rows = await load(ids)
    } catch (error) {
      // No message: a database error carries its query and parameters.
      const { name, code } = error as { name?: string; code?: string }
      const context = { error: name, code, type }
      logger.warn(context, 'search card enrichment unavailable')
    }
  }
  const byId = new Map(rows.map((row) => [rowId(row), row]))
  return list.map((card) => merge(card, byId.get(cardId(card))))
}

const getMalId = ({ malId }: { malId: number }) => malId

/**
 * Adds the search-only fields to the cards of one page.
 *
 * @param page - The plain page a catalog list service returned
 * @returns The same page with enriched cards; music, studios and magazines
 *   (already complete, see {@link searchProducersService}) pass through
 */
export const enrichCatalogPage = async (
  page: CatalogSearchCardsPage
): Promise<CatalogSearchResult> => {
  const { type } = page
  switch (page.type) {
    case 'anime':
      return {
        ...page,
        list: await enrichList(page.list, {
          type,
          cardId: getMalId,
          rowId: getMalId,
          load: repository.getAnime,
          merge: mergeAnimeCard,
        }),
      }
    case 'manga':
      return {
        ...page,
        list: await enrichList(page.list, {
          type,
          cardId: getMalId,
          rowId: getMalId,
          load: repository.getManga,
          merge: mergeMangaCard,
        }),
      }
    case 'characters':
      return {
        ...page,
        list: await enrichList(page.list, {
          type,
          cardId: getMalId,
          rowId: getMalId,
          load: repository.getCharacters,
          merge: mergeCharacterCard,
        }),
      }
    case 'staff':
      return {
        ...page,
        list: await enrichList(page.list, {
          type,
          cardId: getMalId,
          rowId: getMalId,
          load: repository.getStaff,
          merge: mergeStaffCard,
        }),
      }
    case 'artists':
      return {
        ...page,
        list: await enrichList(page.list, {
          type,
          cardId: ({ id }) => id,
          rowId: ({ artistId }) => artistId,
          load: repository.getArtists,
          merge: mergeArtistCard,
        }),
      }
    default:
      return page
  }
}
