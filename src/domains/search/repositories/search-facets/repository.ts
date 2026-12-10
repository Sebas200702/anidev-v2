/**
 * Data access for the search facet vocabulary.
 *
 * @module domains/search/repositories/search-facets/repository
 */
import { db } from '@db/client'
import { demographic, genre } from '@db/schemas/anime-taxonomy'
import {
  animeCompanyTitlesSql,
  magazineTitlesSql,
} from '@search/repositories/search-producers/titles'
import { sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'

/** Filter fields that carry catalog-wide option counts. */
export type TitleFacet = 'format' | 'status' | 'genre' | 'demo'

/** Title count per stored value, per filter field. */
export type TitleFacetCounts = Partial<
  Record<TitleFacet, Record<string, number>>
>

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
    const titles =
      kind === 'studio'
        ? animeCompanyTitlesSql(scope)
        : magazineTitlesSql(scope)
    try {
      const { rows } = await db.execute<{ producer_id: number; title: string }>(
        sql`SELECT DISTINCT ON (producer_id) producer_id, title
          FROM (${titles}) names
          ORDER BY producer_id, (type = 'Default') DESC, id`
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
    const skip = excluded.length
      ? sql`WHERE g.name NOT IN (${sql.join(
          excluded.map((name) => sql`${name}`),
          sql`, `
        )})`
      : sql``
    try {
      const { rows } = await db.execute<{ name: string; count: string }>(
        sql`SELECT g.name, count(*) AS count
          FROM anime_genre ag JOIN genre g ON g.mal_id = ag.genre_id
          ${skip}
          GROUP BY g.name ORDER BY count(*) DESC, g.name LIMIT ${limit}`
      )
      return rows.map(({ name, count }) => ({ name, count: Number(count) }))
    } catch (error) {
      throw dbError('[LIST_SEARCH_POPULAR_GENRES]', { limit }, error)
    }
  },

  /**
   * Catalog-wide title count of every format, status, genre and
   * demographic of anime or manga, keyed by the stored value (one query,
   * a few dozen rows).
   *
   * @throws {InfraError} On database failure (`[COUNT_SEARCH_TITLE_FACETS]`)
   */
  async countTitleFacets(
    catalog: 'anime' | 'manga'
  ): Promise<TitleFacetCounts> {
    const table = sql.raw(catalog)
    const genres = sql.raw(`${catalog}_genre`)
    const demographics = sql.raw(`${catalog}_demographic`)
    const id = sql.raw(`${catalog}_id`)
    try {
      const { rows } = await db.execute<{
        f: TitleFacet
        v: string
        n: string
      }>(
        sql`SELECT 'format' AS f, type AS v, count(*) AS n FROM ${table}
            WHERE type IS NOT NULL GROUP BY type
          UNION ALL SELECT 'status', status, count(*) FROM ${table}
            WHERE status IS NOT NULL GROUP BY status
          UNION ALL SELECT 'genre', g.name, count(DISTINCT x.${id})
            FROM ${genres} x JOIN genre g ON g.mal_id = x.genre_id GROUP BY g.name
          UNION ALL SELECT 'demo', d.name, count(DISTINCT x.${id})
            FROM ${demographics} x JOIN demographic d
            ON d.mal_id = x.demographic_id GROUP BY d.name`
      )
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
