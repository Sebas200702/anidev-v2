/**
 * SQL of the character search without a query (browse mode).
 *
 * @module domains/people/repositories/character-search/browse-sql
 * @remarks
 * No name match narrows the table, so every row is scanned once: the
 * provisional-name and adult floors use the set-based
 * {@link safeCharacterIdSql} (hashed) instead of per-row probes, and the
 * page is a top-N sort over `favorites` (the only popularity column of
 * `character`; ~62k of ~284k rows carry it).
 */
import { character } from '@db/schemas/character'
import { safeCharacterIdSql } from '@people/repositories/shared/safe-character'
import { PROVISIONAL_NAME_PATTERN } from '@people/repositories/shared/sql'
import type { CharacterSearchQuery } from '@people/types'
import { sql, type SQL } from 'drizzle-orm'
import { characterFiltersSql } from './filters'

type BrowseFilters = Pick<CharacterSearchQuery, 'role' | 'language'>

const browseWhereSql = (filters: BrowseFilters): SQL => {
  const malId = sql`${character.malId}`
  const safeId = safeCharacterIdSql(malId)
  const characterFilters = characterFiltersSql(malId, filters)
  return sql`${character.name} NOT LIKE ${PROVISIONAL_NAME_PATTERN}
    AND ${safeId}
    AND ${characterFilters}`
}

/** Most favorited first; `name` sorts alphabetically. Id breaks ties. */
const browseOrderSql = (sort: CharacterSearchQuery['sort']): SQL =>
  sort === 'name'
    ? sql`${character.name}, ${character.malId}`
    : sql`${character.favorites} DESC NULLS LAST, ${character.malId}`

/** One browse page of card rows. */
export const characterBrowsePageSql = ({
  page,
  limit,
  sort,
  ...filters
}: CharacterSearchQuery): SQL => sql`
  SELECT ${character.malId} AS "malId", ${character.name} AS name,
    ${character.nameKanji} AS "nameKanji",
    ${character.favorites} AS favorites
  FROM ${character}
  WHERE ${browseWhereSql(filters)}
  ORDER BY ${browseOrderSql(sort)}
  LIMIT ${limit} OFFSET ${(page - 1) * limit}`

/** Total of the browse list. */
export const characterBrowseCountSql = (filters: BrowseFilters): SQL =>
  sql`SELECT count(*)::int AS total FROM ${character}
    WHERE ${browseWhereSql(filters)}`
