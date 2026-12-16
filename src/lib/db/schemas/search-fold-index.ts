/**
 * Index builders of the folded text search.
 *
 * @module lib/db/schemas/search-fold-index
 * @remarks The search folds both sides (`search_fold()` in SQL,
 * `foldSearchText` in JS, see `@lib/db/text-rank/fold`); these GIN `pg_trgm`
 * indexes must use the exact expressions the search conditions emit
 * (`foldedContainsSql`, `compactFoldedContainsSql`) to stay index-backed.
 */
import { sql } from 'drizzle-orm'
import { index, type AnyPgColumn } from 'drizzle-orm/pg-core'

/** GIN trigram index on `search_fold(column)`. */
export const searchFoldIndex = (name: string, column: AnyPgColumn) =>
  index(name).using('gin', sql`search_fold(${column}) gin_trgm_ops`)

/** GIN trigram index on `replace(search_fold(column), ' ', '')`. */
export const compactSearchFoldIndex = (name: string, column: AnyPgColumn) =>
  index(name).using(
    'gin',
    sql`replace(search_fold(${column}), ' ', '') gin_trgm_ops`
  )
