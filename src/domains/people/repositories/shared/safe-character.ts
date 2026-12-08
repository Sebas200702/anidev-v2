/**
 * Parental `safe` floor of the character queries.
 *
 * @module domains/people/repositories/shared/safe-character
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { character } from '@db/schemas/character'
import { alias, safeAnimeSql } from '@people/repositories/shared/sql'
import { sql, type SQL } from 'drizzle-orm'

/**
 * Keeps a character unless **all** of its appearances are in adult anime.
 *
 * @remarks
 * A character that also appears in a non-adult (or unrated) anime stays
 * visible; one with no appearance at all is not an adult character either.
 */
export const safeCharacterSql = (): SQL =>
  sql`(
    NOT EXISTS (
      SELECT 1 FROM anime_character ac WHERE ac.character_id = ${character.malId}
    )
    OR EXISTS (
      SELECT 1 FROM anime_character ac
      JOIN anime a ON a.mal_id = ac.anime_id
      WHERE ac.character_id = ${character.malId} AND ${safeAnimeSql(alias('a'))}
    )
  )`
