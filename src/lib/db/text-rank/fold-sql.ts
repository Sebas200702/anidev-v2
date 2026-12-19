/**
 * SQL side of the search folding: conditions on `search_fold(column)`.
 *
 * @module lib/db/text-rank/fold-sql
 * @remarks Each condition folds the query with {@link foldSearchText} and
 * the column with the `search_fold()` database function, so both sides are
 * normalized the same way. Every value is a bound parameter.
 */
import { sql, type SQL, type SQLWrapper } from 'drizzle-orm'
import { escapeLike } from '@shared/utils/string'
import { foldSearchText } from './fold'

/** `LIKE` pattern matching `value` anywhere (wildcards escaped). */
const containsPattern = (value: string): string => `%${escapeLike(value)}%`

/** `search_fold(text)`: the database side of {@link foldSearchText}. */
export const searchFoldSql = (text: SQLWrapper): SQL =>
  sql`search_fold(${text})`

/**
 * `search_fold(text)` with its spaces removed, for searches that ignore
 * word breaks (`rezero` finds `Re: Zero`).
 */
export const compactSearchFoldSql = (text: SQLWrapper): SQL =>
  sql`replace(search_fold(${text}), ' ', '')`

/**
 * The folded `text` contains the folded `query` (`LIKE '%q%'` on
 * `search_fold(text)`, served by its `pg_trgm` index).
 *
 * @param text - Column or expression (an index on `search_fold(text)` must
 *   exist for it to be index-backed)
 * @param query - Raw search term
 * @returns The condition, or `undefined` when the query folds to nothing
 *   (`!!!`): callers decide whether that matches nothing or everything
 */
export const foldedContainsSql = (
  text: SQLWrapper,
  query: string
): SQL | undefined => {
  const folded = foldSearchText(query)
  if (!folded) return undefined
  return sql`${searchFoldSql(text)} LIKE ${containsPattern(folded)}`
}

/**
 * The folded `text` *is* the folded `query` (case-, accent- and
 * punctuation-insensitive equality).
 *
 * @returns The condition, or `undefined` when the query folds to nothing
 */
export const foldedEqualsSql = (
  text: SQLWrapper,
  query: string
): SQL | undefined => {
  const folded = foldSearchText(query)
  if (!folded) return undefined
  return sql`${searchFoldSql(text)} = ${folded}`
}

/**
 * Like {@link foldedContainsSql}, ignoring spaces on both sides (the
 * expression of an index on `replace(search_fold(text), ' ', '')`).
 */
export const compactFoldedContainsSql = (
  text: SQLWrapper,
  query: string
): SQL | undefined => {
  const folded = foldSearchText(query).replaceAll(' ', '')
  if (!folded) return undefined
  return sql`${compactSearchFoldSql(text)} LIKE ${containsPattern(folded)}`
}

/**
 * Contains condition of a search box: {@link foldedContainsSql}, or a raw
 * `ILIKE` when the query folds to nothing (`!!!`, `???`), so a title made of
 * punctuation can still be found (unindexed, but such queries are rare).
 *
 * @param text - Column or expression with an index on `search_fold(text)`
 * @param query - Raw search term
 */
export const searchContainsSql = (text: SQLWrapper, query: string): SQL =>
  foldedContainsSql(text, query) ??
  sql`${text} ILIKE ${containsPattern(query.trim())}`
