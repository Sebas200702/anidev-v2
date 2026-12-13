/**
 * Data access for the aggregates of a magazine page.
 *
 * @module domains/producer/repositories/producer-magazine-stats/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import type { StatusCount } from '@producer/mappers/producer-page'
import { magazineMangaFromSql } from './sql'
import type { GenreCountRow } from './types'

const GENRE_JOINS = sql`JOIN manga_genre mg ON mg.manga_id = m.mal_id
  JOIN genre g ON g.mal_id = mg.genre_id`

/** Repository for the counts and breakdowns of a magazine's series. */
export const producerMagazineStatsRepository = {
  /**
   * Counts the magazine's visible series per publication status.
   *
   * @param malId - MyAnimeList producer id
   * @returns One row per status (`null` status included); `[]` for a producer
   *   that serializes nothing
   * @throws {InfraError} On database failure
   */
  async getStatusCounts(malId: number): Promise<StatusCount[]> {
    try {
      const result = await db.execute<StatusCount>(sql`
        SELECT m.status, count(*)::int AS series
        ${magazineMangaFromSql(malId)}
        GROUP BY m.status`)
      return result.rows
    } catch (error) {
      throw dbError('[GET_MAGAZINE_STATUS]', { malId }, error)
    }
  },

  /**
   * Ranks the genres of the magazine's series.
   *
   * @param malId - MyAnimeList producer id
   * @param limit - Genres to return
   * @returns Genres by series count, then name
   * @throws {InfraError} On database failure
   */
  async getTopGenres(malId: number, limit: number): Promise<GenreCountRow[]> {
    try {
      const result = await db.execute<GenreCountRow>(sql`
        SELECT g.name, count(*)::int AS count
        ${magazineMangaFromSql(malId, GENRE_JOINS)}
        GROUP BY g.name ORDER BY count DESC, g.name LIMIT ${limit}`)
      return result.rows
    } catch (error) {
      throw dbError('[GET_MAGAZINE_GENRES]', { malId }, error)
    }
  },
}
