/**
 * SQL fragments shared by the people repositories.
 *
 * @module domains/people/repositories/shared/sql
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { PROVISIONAL_CHARACTER_NAME_PREFIX } from '@anime/constants'
import { sql, type SQL } from 'drizzle-orm'

/** `LIKE` pattern of provisional character names (`Personaje <id>`). */
export const PROVISIONAL_NAME_PATTERN = `${PROVISIONAL_CHARACTER_NAME_PREFIX}%`

/** Table alias for raw SQL (`a`, `m`, …); a fixed identifier, never input. */
export const alias = (name: string): SQL => sql.raw(name)

/**
 * `safe` floor for an anime alias: the stored `is_adult` flag (non-adult
 * rating and no adult genre, kept by database triggers).
 */
export const safeAnimeSql = (table: SQL): SQL => sql`(NOT ${table}.is_adult)`

/** `safe` floor for a manga alias: the stored flag (no adult genre). */
export const safeMangaSql = (table: SQL): SQL => sql`(NOT ${table}.is_adult)`

/** Sort rank of a raw cast role: main, supporting, then everything else. */
export const castRoleRankSql = (role: SQL): SQL =>
  sql`CASE lower(${role}) WHEN 'main' THEN 0 WHEN 'supporting' THEN 1 ELSE 2 END`

/** `LIMIT … OFFSET …` of a 1-based page. */
export const pageSql = ({ page, limit }: { page: number; limit: number }) =>
  sql`LIMIT ${limit} OFFSET ${(page - 1) * limit}`
