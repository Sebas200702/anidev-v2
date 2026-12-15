/**
 * The `safe` parental floor as one reusable SQL predicate.
 *
 * @module domains/anime/repositories/parental-floor/util
 */
import { anime } from '@db/schemas/anime'
import {
  getTableColumns,
  getTableName,
  is,
  sql,
  type SQL,
  type SQLWrapper,
} from 'drizzle-orm'
import { PgColumn } from 'drizzle-orm/pg-core'

/** Drizzle's key for the real table name behind an alias. */
const ORIGINAL_NAME = Symbol.for('drizzle:OriginalName')

/** True for the `anime` table and any alias of it (never another table). */
const isAnimeTable = (table: PgColumn['table']): boolean =>
  (table as unknown as Record<symbol, unknown>)[ORIGINAL_NAME] ===
  getTableName(anime)

/**
 * Predicate that is true when an anime may appear in the `safe` catalog.
 *
 * @param animeId - Column or SQL fragment holding the anime MAL id
 * @param _rating - Unused: kept so every caller keeps its signature
 * @returns Drizzle `SQL` to `AND` into a `WHERE`
 *
 * @remarks
 * Reads the stored `anime.is_adult` flag, which database triggers keep equal
 * to: rating in `ADULT_RATINGS`, a genre in `ADULT_GENRES` (any rating), or a
 * NULL rating with a genre in `ADULT_GENRES_WHEN_UNRATED`
 * (`anime_adult_value`, migration `0033`). When `animeId` is an `anime`
 * column (aliased tables included) the flag of that same row is used with no
 * extra lookup; for any other id (a foreign key, a raw fragment) it is
 * fetched by primary key. Raw-SQL callers with a table alias use
 * `safeAnimeSql` instead, which reads the flag of the alias directly.
 *
 * @example
 * ```ts
 * where(safeAnimeFloor(anime.malId, anime.rating))
 * ```
 */
export const safeAnimeFloor = (
  animeId: SQLWrapper,
  _rating: SQLWrapper
): SQL => {
  if (
    is(animeId, PgColumn) &&
    animeId.name === 'mal_id' &&
    isAnimeTable(animeId.table)
  ) {
    const flag = (getTableColumns(animeId.table) as Record<string, unknown>)
      .isAdult
    if (flag) return sql`(NOT ${flag})`
  }
  return sql`(NOT COALESCE(
    (SELECT ${anime.isAdult} FROM ${anime} WHERE ${anime.malId} = ${animeId}),
    false
  ))`
}
