/**
 * Data access for the aggregates of a studio page.
 *
 * @module domains/producer/repositories/producer-studio-stats/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import type { YearCount } from '@producer/mappers/producer-page'
import { studioAnimeFromSql } from './sql'
import type { GenreCountRow, StudioSummaryRow } from './types'

const GENRE_JOINS = sql`JOIN anime_genre ag ON ag.anime_id = a.mal_id
  JOIN genre g ON g.mal_id = ag.genre_id`

/** Repository for the counts, averages and breakdowns of a studio's anime. */
export const producerStudioStatsRepository = {
  /**
   * Counts the studio's visible anime and summarises their scores and years.
   *
   * @param malId - MyAnimeList producer id
   * @returns The summary; `anime` is `0` when the producer is no studio
   * @throws {InfraError} On database failure
   */
  async getSummary(malId: number): Promise<StudioSummaryRow> {
    try {
      const result = await db.execute<StudioSummaryRow>(sql`
        SELECT count(*)::int AS anime,
          round((avg(a.score) FILTER (WHERE a.score > 0))::numeric, 2)::float
            AS "avgScore",
          min(a.year) FILTER (WHERE a.year > 0)::int AS "firstYear",
          max(a.year) FILTER (WHERE a.year > 0)::int AS "lastYear"
        ${studioAnimeFromSql(malId)}`)
      return (
        result.rows[0] ?? {
          anime: 0,
          avgScore: null,
          firstYear: null,
          lastYear: null,
        }
      )
    } catch (error) {
      throw dbError('[GET_STUDIO_SUMMARY]', { malId }, error)
    }
  },

  /**
   * Counts the studio's anime per release year.
   *
   * @param malId - MyAnimeList producer id
   * @returns Years with at least one anime, ascending
   * @throws {InfraError} On database failure
   */
  async getAnimePerYear(malId: number): Promise<YearCount[]> {
    try {
      const result = await db.execute<YearCount>(sql`
        SELECT a.year::int AS year, count(*)::int AS count
        ${studioAnimeFromSql(malId)} AND a.year > 0
        GROUP BY a.year ORDER BY a.year`)
      return result.rows
    } catch (error) {
      throw dbError('[GET_STUDIO_PER_YEAR]', { malId }, error)
    }
  },

  /**
   * Ranks the genres of the studio's anime.
   *
   * @param malId - MyAnimeList producer id
   * @param limit - Genres to return
   * @returns Genres by anime count, then name
   * @throws {InfraError} On database failure
   */
  async getTopGenres(malId: number, limit: number): Promise<GenreCountRow[]> {
    try {
      const result = await db.execute<GenreCountRow>(sql`
        SELECT g.name, count(*)::int AS count
        ${studioAnimeFromSql(malId, GENRE_JOINS)}
        GROUP BY g.name ORDER BY count DESC, g.name LIMIT ${limit}`)
      return result.rows
    } catch (error) {
      throw dbError('[GET_STUDIO_GENRES]', { malId }, error)
    }
  },
}
