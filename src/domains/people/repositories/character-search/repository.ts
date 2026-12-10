/**
 * Data access for the character search (by name, or browse with filters).
 *
 * @module domains/people/repositories/character-search/repository
 */
import { db } from '@db/client'
import { character } from '@db/schemas/character'
import { dbError } from '@shared/errors/db-errors'
import type {
  CharacterCardRow,
  CharacterSearchFilters,
  CharacterSearchQuery,
} from '@people/types'
import { sql, type SQL } from 'drizzle-orm'
import { characterBrowseCountSql, characterBrowsePageSql } from './browse-sql'
import { characterSearchOrderSql, characterSearchWindow } from './order'
import {
  castFloorSql,
  characterCountSql,
  characterPageCteSql,
} from './page-sql'

/** One page of a text search, ordered by `sort` (`relevance` default). */
const textPageSql = (
  query: string,
  { page, limit, sort, role, language }: CharacterSearchQuery
): SQL => {
  const offset = (page - 1) * limit
  const window = characterSearchWindow(sort, offset + limit)
  return sql`
    ${characterPageCteSql(query, window, { role, language })}
    SELECT ${character.malId} AS "malId", ${character.name} AS name,
      ${character.nameKanji} AS "nameKanji",
      ${character.favorites} AS favorites
    FROM ${character}
    JOIN candidates ON candidates.id = ${character.malId}
    LEFT JOIN best ON best.id = ${character.malId}
    LEFT JOIN matched ON matched.id = ${character.malId}
    WHERE ${castFloorSql}
    ORDER BY ${characterSearchOrderSql(sort)}
    LIMIT ${limit} OFFSET ${offset}`
}

/**
 * Repository for searching characters by name, or by the title of a
 * non-adult anime or manga they appear in, and for browsing them without a
 * query. Provisional names and adult-only characters are never returned.
 */
export const characterSearchRepository = {
  /**
   * Loads one page. With a query: closest name first
   * (`characterMatchTierSql`; the cast of a title that *is* the query sits
   * right after whole-word names, the cast of titles that only contain it
   * last), then MAL records before legacy AniList-only twins, main roles and
   * the work's members. Without one: most favorited first. `sort` swaps the
   * order (`favorites`, `name`); `role` / `language` narrow the list.
   *
   * @param query - Validated `{ query?, role?, language?, sort?, page, limit }`
   * @returns Card rows
   * @throws {InfraError} On database failure
   */
  async search(query: CharacterSearchQuery): Promise<CharacterCardRow[]> {
    const { page, limit } = query
    try {
      const result = await db.execute<CharacterCardRow>(
        query.query
          ? textPageSql(query.query, query)
          : characterBrowsePageSql(query)
      )
      return result.rows
    } catch (error) {
      throw dbError('[SEARCH_CHARACTERS]', { page, limit }, error)
    }
  },

  /**
   * Counts the matches of a search, with the same filters as the page.
   *
   * @param filters - `{ query?, role?, language? }`, or a bare query
   * @returns Total matches
   * @throws {InfraError} On database failure
   */
  async count(filters: CharacterSearchFilters | string): Promise<number> {
    const { query, role, language }: CharacterSearchFilters =
      typeof filters === 'string' ? { query: filters } : filters
    try {
      const result = await db.execute<{ total: number }>(
        query
          ? characterCountSql(query, { role, language })
          : characterBrowseCountSql({ role, language })
      )
      return result.rows[0]?.total ?? 0
    } catch (error) {
      throw dbError('[COUNT_CHARACTERS]', {}, error)
    }
  },
}
