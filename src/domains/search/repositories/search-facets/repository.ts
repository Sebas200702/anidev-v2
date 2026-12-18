/**
 * Data access for the search facet vocabulary.
 *
 * @module domains/search/repositories/search-facets/repository
 */
import { db } from '@db/client'
import { demographic, genre } from '@db/schemas/anime-taxonomy'
import { sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { popularGenresSql, producerNamesSql, titleFacetCountsSql } from './sql'
import type { TitleFacet, TitleFacetCounts } from './types'

/**
 * Reads the facet vocabularies (genres, demographics, producer names) and
 * the per-value title counts shown beside the filter options.
 *
 * @remarks Every query wraps failures with {@link dbError}.
 */
export const searchFacetsRepository = {
  /**
   * Lists every genre name (a few dozen rows).
   *
   * @throws {InfraError} On database failure (`[LIST_SEARCH_GENRES]`)
   */
  async listGenreNames(): Promise<string[]> {
    try {
      const rows = await db.select({ name: genre.name }).from(genre)
      return rows.map(({ name }) => name)
    } catch (error) {
      throw dbError('[LIST_SEARCH_GENRES]', {}, error)
    }
  },

  /**
   * Lists every demographic name (Shounen, Seinen, …; a handful of rows).
   *
   * @throws {InfraError} On database failure (`[LIST_SEARCH_DEMOGRAPHICS]`)
   */
  async listDemographicNames(): Promise<string[]> {
    try {
      const rows = await db.select({ name: demographic.name }).from(demographic)
      return rows.map(({ name }) => name)
    } catch (error) {
      throw dbError('[LIST_SEARCH_DEMOGRAPHICS]', {}, error)
    }
  },

  /**
   * Names of the given companies, keyed by MAL id: anime-company titles for
   * studios, magazine titles for magazines (one producer id can carry both,
   * e.g. 11 = Madhouse and LaLa). `Default` first, then the oldest title.
   * Unknown ids are absent.
   *
   * @throws {InfraError} On database failure (`[LIST_SEARCH_PRODUCER_NAMES]`)
   */
  async listProducerNames(
    ids: readonly number[],
    kind: 'studio' | 'magazine'
  ): Promise<Map<number, string>> {
    if (!ids.length) return new Map()
    const scope = sql`(${sql.join(
      ids.map((id) => sql`${id}`),
      sql`, `
    )})`
    try {
      const { rows } = await db.execute<{ producer_id: number; title: string }>(
        producerNamesSql(scope, kind)
      )
      return new Map(rows.map((row) => [Number(row.producer_id), row.title]))
    } catch (error) {
      throw dbError('[LIST_SEARCH_PRODUCER_NAMES]', { ids, kind }, error)
    }
  },

  /**
   * The anime genres with most titles, with their counts, leaving out the
   * `excluded` names (adult genres).
   *
   * @throws {InfraError} On database failure (`[LIST_SEARCH_POPULAR_GENRES]`)
   */
  async listPopularGenres(
    limit: number,
    excluded: readonly string[]
  ): Promise<{ name: string; count: number }[]> {
    try {
      const { rows } = await db.execute<{ name: string; count: string }>(
        popularGenresSql(limit, excluded)
      )
      return rows.map(({ name, count }) => ({ name, count: Number(count) }))
    } catch (error) {
      throw dbError('[LIST_SEARCH_POPULAR_GENRES]', { limit }, error)
    }
  },

  /**
   * Catalog-wide title count of every format, status, genre and
   * demographic of anime or manga, keyed by the stored value (one query,
   * a few dozen rows). With `malIds` (anime only) it counts just those
   * candidates that pass the parental floor (image search, S27).
   *
   * @throws {InfraError} On database failure (`[COUNT_SEARCH_TITLE_FACETS]`)
   */
  async countTitleFacets(
    catalog: 'anime' | 'manga',
    malIds?: readonly number[]
  ): Promise<TitleFacetCounts> {
    try {
      const { rows } = await db.execute<{
        f: TitleFacet
        v: string
        n: string
      }>(titleFacetCountsSql(catalog, malIds))
      const counts: TitleFacetCounts = {}
      for (const { f, v, n } of rows) {
        counts[f] = { ...counts[f], [v]: Number(n) }
      }
      return counts
    } catch (error) {
      throw dbError('[COUNT_SEARCH_TITLE_FACETS]', { catalog }, error)
    }
  },
}
