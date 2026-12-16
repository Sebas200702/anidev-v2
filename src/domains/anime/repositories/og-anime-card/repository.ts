/**
 * Narrow read of the anime fields an Open Graph card prints.
 *
 * @module domains/anime/repositories/og-anime-card/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'
import type { OgAnimeCardRow } from './types'

/** Reads one anime in a single round trip, instead of the full payload. */
export const ogAnimeCardRepository = {
  /**
   * Loads the card fields, genre names and studio names of an anime.
   *
   * @param malId - MyAnimeList identifier
   * @returns The row, or `null` when the anime is missing or adult
   * @throws {InfraError} (`[GET_OG_ANIME_CARD]`)
   *
   * @remarks One statement: the genre and studio lists are scalar subqueries
   * over the link-table indexes, so the card costs 1 query, not 3.
   */
  async getCard(malId: number): Promise<OgAnimeCardRow | null> {
    try {
      const result = await db.execute<OgAnimeCardRow>(sql`
        SELECT a.title, a.type, a.status, a.season, a.year, a.episodes,
          a.score, a.rank, a.rating, a.source,
          COALESCE((SELECT json_agg(g.name)
            FROM anime_genre ag JOIN genre g ON g.mal_id = ag.genre_id
            WHERE ag.anime_id = a.mal_id), '[]'::json) AS genres,
          COALESCE((SELECT json_agg(pt.title)
            FROM anime_producer ap
            JOIN producer_title pt ON pt.producer_id = ap.producer_id
            WHERE ap.anime_id = a.mal_id AND ap.role = 'studio'),
            '[]'::json) AS studios
        FROM anime a
        WHERE a.mal_id = ${malId} AND NOT a.is_adult`)
      return result.rows[0] ?? null
    } catch (error) {
      throw dbError('[GET_OG_ANIME_CARD]', { malId }, error)
    }
  },
}
