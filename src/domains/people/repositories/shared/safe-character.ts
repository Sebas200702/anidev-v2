/**
 * Parental `safe` floor of the character queries.
 *
 * @module domains/people/repositories/shared/safe-character
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { character } from '@db/schemas/character'
import {
  alias,
  safeAnimeSql,
  safeMangaSql,
} from '@people/repositories/shared/sql'
import { sql, type SQL } from 'drizzle-orm'

/**
 * Keeps a character unless **all** of its appearances (anime and manga) are
 * adult works.
 *
 * @remarks
 * A character that also appears in a non-adult (or unrated) anime or manga
 * stays visible; one with no appearance at all is not an adult character
 * either. The manga side matches the ranking floor in
 * `character-search/ranking.ts`: a character known only from adult manga is
 * hidden too.
 *
 * @param id - Character id expression; defaults to the drizzle `character`
 * table's `mal_id`, pass e.g. `sql`ch.mal_id`` for an aliased `FROM character ch`
 */
export const safeCharacterSql = (id: SQL = sql`${character.malId}`): SQL =>
  sql`(
    EXISTS (
      SELECT 1 FROM anime_character ac
      JOIN anime a ON a.mal_id = ac.anime_id
      WHERE ac.character_id = ${id} AND ${safeAnimeSql(alias('a'))}
    )
    OR EXISTS (
      SELECT 1 FROM manga_character mc
      JOIN manga m ON m.mal_id = mc.manga_id
      WHERE mc.character_id = ${id} AND ${safeMangaSql(alias('m'))}
    )
    OR (
      NOT EXISTS (
        SELECT 1 FROM anime_character ac WHERE ac.character_id = ${id}
      )
      AND NOT EXISTS (
        SELECT 1 FROM manga_character mc WHERE mc.character_id = ${id}
      )
    )
  )`

/**
 * Set-based form of {@link safeCharacterSql} for whole-table scans: `id` is
 * not one of the characters whose every anime and manga appearance is adult.
 *
 * @remarks
 * The per-row `EXISTS` triple costs several index probes per character; this
 * list is built once and hashed.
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
      AND NOT EXISTS (
        SELECT 1 FROM manga_character sm
        JOIN manga m ON m.mal_id = sm.manga_id
        WHERE sm.character_id = ac.character_id
          AND ${safeMangaSql(alias('m'))}
      )
    UNION
    SELECT mc.character_id FROM manga_character mc
    JOIN manga m2 ON m2.mal_id = mc.manga_id
    WHERE NOT ${safeMangaSql(alias('m2'))}
      AND NOT EXISTS (
        SELECT 1 FROM anime_character sc
        JOIN anime sa ON sa.mal_id = sc.anime_id
        WHERE sc.character_id = mc.character_id
          AND ${safeAnimeSql(alias('sa'))}
      )
      AND NOT EXISTS (
        SELECT 1 FROM manga_character sm
        JOIN manga m ON m.mal_id = sm.manga_id
        WHERE sm.character_id = mc.character_id
          AND ${safeMangaSql(alias('m'))}
      )
  )`
