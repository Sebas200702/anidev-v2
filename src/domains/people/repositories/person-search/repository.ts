/**
 * Data access for the person (staff) search: by name, or browse with filters.
 *
 * @module domains/people/repositories/person-search/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import type {
  PersonCardRow,
  PersonSearchFilters,
  PersonSearchQuery,
} from '@people/types'
import { personCountSql, personPageSql } from './page-sql'

/** Repository for searching people by name (GIN `pg_trgm` on `name`). */
export const personSearchRepository = {
  /**
   * Loads one page. With a query: closest name first (any word order), then
   * the most credited. Without one: the most credited. `sort` swaps the
   * order (`favorites`, `name`); `kind` / `language` / `decade` narrow it.
   *
   * @param query - Validated `{ query?, kind?, language?, decade?, sort?, page, limit }`
   * @returns Card rows
   * @throws {InfraError} On database failure
   */
  async search(query: PersonSearchQuery): Promise<PersonCardRow[]> {
    const { page, limit } = query
    try {
      const result = await db.execute<PersonCardRow>(personPageSql(query))
      return result.rows
    } catch (error) {
      throw dbError('[SEARCH_PEOPLE]', { page, limit }, error)
    }
  },

  /**
   * Counts the matches of a search, with the same filters as the page.
   *
   * @param filters - `{ query?, kind?, language?, decade? }`, or a bare query
   * @returns Total matches
   * @throws {InfraError} On database failure
   */
  async count(filters: PersonSearchFilters | string): Promise<number> {
    const { query, kind, language, decade }: PersonSearchFilters =
      typeof filters === 'string' ? { query: filters } : filters
    try {
      const result = await db.execute<{ total: number }>(
        personCountSql({ query, kind, language, decade })
      )
      return result.rows[0]?.total ?? 0
    } catch (error) {
      throw dbError('[COUNT_PEOPLE]', {}, error)
    }
  },
}
