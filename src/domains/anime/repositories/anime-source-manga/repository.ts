/**
 * Data access for the manga an anime adapts.
 *
 * @module domains/anime/repositories/anime-source-manga/repository
 */
import { db } from '@db/client'
import { alias, safeMangaSql } from '@people/repositories/shared/sql'
import { dbError } from '@shared/errors/db-errors'
import { sql } from 'drizzle-orm'

const m = alias('m')

/** The manga an anime adapts: id plus the title its slug comes from. */
export type SourceManga = { malId: number; title: string }

/**
 * Repository for the manga behind an anime.
 *
 * @remarks
 * `manga_relation` only links manga to manga, so the source is the most
 * popular non-adult manga with the same romaji (or English) title as an
 * anime whose `source` is a manga. Mirrors the adaptation lookup of the
 * search preview, in the other direction. A blank title never matches: 2875
 * anime have `title_english = ''`, which would otherwise equal the ~56k manga
 * with an empty English title (a false positive, and a slow scan).
 */
export const animeSourceMangaRepository = {
  /**
   * @param animeId - MyAnimeList anime id
   * @returns The manga MAL id and romaji title (for its slug URL), or `null`
   * when the catalog has no match
   * @throws {InfraError} (`[GET_ANIME_SOURCE_MANGA]`)
   */
  async findSourceManga(animeId: number): Promise<SourceManga | null> {
    try {
      const result = await db.execute<SourceManga>(sql`
        WITH a AS (
          SELECT title, title_english FROM anime
          WHERE mal_id = ${animeId} AND source ILIKE '%manga%'
        ), hits AS (
          (SELECT m.mal_id, m.title, m.members FROM a, manga m
            WHERE a.title <> '' AND lower(m.title) = lower(a.title)
              AND ${safeMangaSql(m)}
            ORDER BY m.members DESC NULLS LAST, m.mal_id
            LIMIT 1)
          UNION ALL
          (SELECT m.mal_id, m.title, m.members FROM a, manga m
            WHERE a.title_english <> ''
              AND lower(m.title_english) = lower(a.title_english)
              AND ${safeMangaSql(m)}
            ORDER BY m.members DESC NULLS LAST, m.mal_id
            LIMIT 1)
        )
        SELECT mal_id AS "malId", title FROM hits
        ORDER BY members DESC NULLS LAST, mal_id
        LIMIT 1`)
      return result.rows[0] ?? null
    } catch (error) {
      throw dbError('[GET_ANIME_SOURCE_MANGA]', { animeId }, error)
    }
  },
}
