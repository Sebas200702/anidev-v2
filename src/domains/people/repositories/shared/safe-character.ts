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

/**
 * Set-based form of {@link safeCharacterSql} for whole-table scans: `id` is
 * not one of the characters whose every appearance is in an adult anime.
 *
 * @remarks
 * The per-row `EXISTS` pair costs two index probes per character (~1 s over
 * the whole table); this list (~6k ids) is built once and hashed.
 *
 * @param id - Character id expression (e.g. `character.mal_id`)
 */
export const safeCharacterIdSql = (id: SQL): SQL =>
  sql`${id} NOT IN (
    SELECT ac.character_id FROM anime_character ac
    JOIN anime a ON a.mal_id = ac.anime_id
    WHERE NOT ${safeAnimeSql(alias('a'))}
      AND NOT EXISTS (
        SELECT 1 FROM anime_character sc
        JOIN anime sa ON sa.mal_id = sc.anime_id
        WHERE sc.character_id = ac.character_id
          AND ${safeAnimeSql(alias('sa'))}
      )
  )`
