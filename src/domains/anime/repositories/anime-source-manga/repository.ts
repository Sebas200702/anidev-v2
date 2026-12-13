/**
 * Data access for the manga an anime adapts.
 *
 * @module domains/anime/repositories/anime-source-manga/repository
 */
import { db } from '@db/client'
import {
  alias,
  safeMangaSql,
} from '@people/repositories/shared/sql'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'

const m = alias('m')

/**
 * Repository for the manga behind an anime.
 *
 * @remarks
 * `manga_relation` only links manga to manga, so the source is the most
 * popular non-adult manga with the same romaji (or English) title as an
 * anime whose `source` is a manga. Mirrors the adaptation lookup of the
 * search preview, in the other direction.
 */
export const animeSourceMangaRepository = {
  /**
   * @param animeId - MyAnimeList anime id
   * @returns The manga MAL id, or `null` when the catalog has no match
   * @throws {InfraError} (`[GET_ANIME_SOURCE_MANGA]`)
   */
  async findSourceMangaId(animeId: number): Promise<number | null> {
    try {
      const result = await db.execute<{ malId: number }>(sql`
        SELECT m.mal_id AS "malId"
        FROM anime a
        JOIN manga m ON (lower(m.title) = lower(a.title)
          OR lower(m.title_english) = lower(a.title_english))
        WHERE a.mal_id = ${animeId}
          AND a.source ILIKE '%manga%'
          AND ${safeMangaSql(m)}
        ORDER BY m.members DESC NULLS LAST, m.mal_id
        LIMIT 1`)
      return result.rows[0]?.malId ?? null
    } catch (error) {
      throw dbError('[GET_ANIME_SOURCE_MANGA]', { animeId }, error)
    }
  },
}
