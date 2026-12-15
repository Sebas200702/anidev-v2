/**
 * Catalog hydration for image search matches.
 *
 * @module domains/search/services/image-search/hydrate
 */

import { mapAnimeListToCards } from '@anime/mappers'
import type { AnimeDB } from '@anime/types'
import { enrichCatalogPage } from '@search/services/catalog-search/enrich/enrich'
import type { AnimeSearchCard } from '@search/services/catalog-search/types'

/**
 * Maps raw catalog {@link AnimeDB} rows into enriched {@link AnimeSearchCard}
 * items matching the catalog search contract.
 */
export async function hydrateAnimeCards(
  rows: AnimeDB[]
): Promise<AnimeSearchCard[]> {
  if (rows.length === 0) return []
  const cards = mapAnimeListToCards({ animeList: rows })
  const enriched = await enrichCatalogPage({
    type: 'anime',
    list: cards,
    total: cards.length,
  })
  return enriched.list as AnimeSearchCard[]
}
