/**
 * Data access for the works where a character appears.
 *
 * @module domains/people/repositories/character-appearances/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import {
  alias,
  castRoleRankSql,
  pageSql,
  safeAnimeSql,
  safeMangaSql,
} from '@people/repositories/shared/sql'
import type {
  AppearanceCounts,
  AppearanceRow,
  PeopleMedium,
  PeoplePage,
} from '@people/types'
import { sql } from 'drizzle-orm'

const safeAnime = safeAnimeSql(alias('a'))
const safeManga = safeMangaSql(alias('m'))
const roleRank = castRoleRankSql(alias('role'))

/**
 * Anime and manga appearances, one row per work. The source can hold the
 * same pair twice with different role casing (`MAIN` / `Main`), so each
 * work keeps its most important role.
 */
const appearancesSql = (malId: number) => sql`
  SELECT DISTINCT ON (medium, "malId") medium, "malId", title, "titleEnglish", "titleJapanese", role FROM (
    SELECT 'anime' AS medium, a.mal_id AS "malId", a.title,
      a.title_english AS "titleEnglish", a.title_japanese AS "titleJapanese", ac.role
    FROM anime_character ac JOIN anime a ON a.mal_id = ac.anime_id
    WHERE ac.character_id = ${malId} AND ${safeAnime}
    UNION ALL
    SELECT 'manga', m.mal_id, m.title, m.title_english, m.title_japanese, mc.role
    FROM manga_character mc JOIN manga m ON m.mal_id = mc.manga_id
    WHERE mc.character_id = ${malId} AND ${safeManga}
  ) credits
  ORDER BY medium, "malId", ${roleRank}`

/** Repository of a character's appearances (`safe` floor on both media). */
export const characterAppearancesRepository = {
  /**
   * Loads one page of appearances: main roles first, then by title.
   *
   * @param malId - MyAnimeList character id
   * @param page - Pagination
   * @returns Appearance rows with the raw role
   * @throws {InfraError} On database failure
   */
  async getAppearances(
    malId: number,
    page: PeoplePage
  ): Promise<AppearanceRow[]> {
    try {
      const result = await db.execute<AppearanceRow>(sql`
        SELECT * FROM (${appearancesSql(malId)}) works
        ORDER BY ${roleRank}, title, medium, "malId"
        ${pageSql(page)}`)
      return result.rows
    } catch (error) {
      throw dbError('[GET_CHARACTER_APPEARANCES]', { malId }, error)
    }
  },

  /**
   * Counts the appearances.
   *
   * @param malId - MyAnimeList character id
   * @returns Total works
   * @throws {InfraError} On database failure
   */
  async count(malId: number): Promise<number> {
    try {
      const result = await db.execute<{ total: number }>(
        sql`SELECT count(*)::int AS total FROM (${appearancesSql(malId)}) works`
      )
      return result.rows[0]?.total ?? 0
    } catch (error) {
      throw dbError('[COUNT_CHARACTER_APPEARANCES]', { malId }, error)
    }
  },

  /**
   * Counts the appearances per medium.
   *
   * @param malId - MyAnimeList character id
   * @returns Anime and manga totals (`0` when none)
   * @throws {InfraError} On database failure
   */
  async countByMedium(malId: number): Promise<AppearanceCounts> {
    try {
      const result = await db.execute<{ medium: PeopleMedium; total: number }>(
        sql`SELECT medium, count(*)::int AS total FROM (${appearancesSql(malId)}) works GROUP BY medium`
      )
      const totals = { anime: 0, manga: 0 }
      for (const { medium, total } of result.rows) totals[medium] = total
      return totals
    } catch (error) {
      throw dbError('[COUNT_CHARACTER_APPEARANCES_BY_MEDIUM]', { malId }, error)
    }
  },
}
