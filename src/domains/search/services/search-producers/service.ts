/**
 * Studios (anime companies) and magazines (manga magazines) searches.
 *
 * @module domains/search/services/search-producers/service
 */
import type { StaleResult } from '@lib/cache/cache-store-types'
import {
  searchMagazinesCache,
  searchStudiosCache,
} from '@search/cache/search-producers'
import { mapMagazineCard } from '@search/mappers/magazine-card'
import { mapStudioCard } from '@search/mappers/studio-card'
import {
  type MagazineSearchQuery,
  type StudioSearchQuery,
  searchProducersRepository as repository,
} from '@search/repositories/search-producers'
import type {
  MagazineSearchCard,
  StudioSearchCard,
} from '@search/services/catalog-search'
import { normalizeMagazineQuery, normalizeStudioQuery } from './helpers'

type Page<Card> = StaleResult<{ list: Card[]; total: number }>

/**
 * One query per page: its rows carry the total. Only an empty page past the
 * first needs the count query.
 */
const loadPage = async <Row extends { total: number }, Card>(
  page: number,
  rows: Promise<Row[]>,
  count: () => Promise<number>,
  toCard: (row: Omit<Row, 'total'>) => Card
): Promise<{ list: Card[]; total: number }> => {
  const found = await rows
  return {
    list: found.map(({ total: _, ...row }) => toCard(row)),
    total: found[0]?.total ?? (page > 1 ? await count() : 0),
  }
}

/**
 * Searches the `producer` table without mixing its two merged MAL catalogs.
 *
 * @remarks
 * Both share the producer cache (a day, stale fallback): credits only change
 * with catalog ingestion. Requests are normalized first (`helpers.ts`), so
 * every filter varies the cache key and equivalent requests share one. A
 * blank query browses (most titles first).
 */
export const searchProducersService = {
  /**
   * Anime companies (studios, producers, licensors) by company title,
   * credit role, title count and founding decade.
   *
   * @throws {InfraError} On database failure with no cached copy
   */
  searchStudios(request: StudioSearchQuery): Promise<Page<StudioSearchCard>> {
    const query = normalizeStudioQuery(request)
    return searchStudiosCache.wrapStale(query, () =>
      loadPage(
        query.page,
        repository.getStudios(query),
        () => repository.countStudios(query),
        mapStudioCard
      )
    )
  },

  /**
   * Manga magazines by magazine title, title count and publishing activity.
   *
   * @throws {InfraError} On database failure with no cached copy
   */
  searchMagazines(
    request: MagazineSearchQuery
  ): Promise<Page<MagazineSearchCard>> {
    const query = normalizeMagazineQuery(request)
    return searchMagazinesCache.wrapStale(query, () =>
      loadPage(
        query.page,
        repository.getMagazines(query),
        () => repository.countMagazines(query),
        mapMagazineCard
      )
    )
  },
}
