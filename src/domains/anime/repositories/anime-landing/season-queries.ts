/**
 * Season picks, the season feature and the studio name of the anime landing,
 * spread into `animeLandingRepository`.
 *
 * @module domains/anime/repositories/anime-landing/season-queries
 */
import { alias, safeAnimeSql } from '@people/repositories/shared'
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { sql } from 'drizzle-orm'
import { run } from './run'
import type { FeatureRow, PickRow } from './types'

const a = alias('a')

export const animeLandingSeasonQueries = {
  /** Name of the first studio credited on an anime. */
  async findStudioName(malId: number): Promise<string | null> {
    const rows = await run<{ title: string }>(
      '[ANIME_LANDING_STUDIO]',
      sql`SELECT pt.title FROM anime_producer ap
        JOIN producer_title pt ON pt.producer_id = ap.producer_id
          AND pt.type = ${DEFAULT_PRODUCER_TITLE_TYPE}
        WHERE ap.anime_id = ${malId} AND ap.role = 'studio'
        ORDER BY pt.id LIMIT 1`
    )
    return rows[0]?.title ?? null
  },

  /**
   * Genres and the start of the synopsis of a season's best-known anime.
   *
   * @param season - Lower-case season name (`fall`)
   */
  findPickFacts: (
    season: string,
    year: number,
    limit: number
  ): Promise<PickRow[]> =>
    run<PickRow>(
      '[ANIME_LANDING_PICKS]',
      sql`SELECT a.mal_id AS "malId", left(a.synopsis, 240) AS synopsis,
          ARRAY(SELECT g.name FROM anime_genre ag
            JOIN genre g ON g.mal_id = ag.genre_id
            WHERE ag.anime_id = a.mal_id ORDER BY g.name LIMIT 4) AS genres
        FROM anime a
        WHERE lower(a.season) = ${season} AND a.year = ${year}
          AND ${safeAnimeSql(a)}
        ORDER BY a.members DESC NULLS LAST, a.mal_id
        LIMIT ${limit}`
    ),

  /**
   * The best-known anime of a season that has a banner.
   *
   * @param season - Lower-case season name (`fall`)
   */
  async findSeasonFeature(
    season: string,
    year: number
  ): Promise<FeatureRow | null> {
    const rows = await run<FeatureRow>(
      '[ANIME_LANDING_FEATURE]',
      sql`SELECT a.mal_id AS "malId", a.title, a.type, a.episodes,
          a.broadcast_day AS "broadcastDay",
          (SELECT pt.title FROM anime_producer ap
            JOIN producer_title pt ON pt.producer_id = ap.producer_id
              AND pt.type = ${DEFAULT_PRODUCER_TITLE_TYPE}
            WHERE ap.anime_id = a.mal_id AND ap.role = 'studio'
            ORDER BY pt.id LIMIT 1) AS studio
        FROM anime a
        WHERE lower(a.season) = ${season} AND a.year = ${year}
          AND ${safeAnimeSql(a)}
          AND EXISTS (SELECT 1 FROM anime_media am
            WHERE am.anime_id = a.mal_id AND am.media_type = 'banner')
        ORDER BY a.members DESC NULLS LAST, a.mal_id
        LIMIT 1`
    )
    return rows[0] ?? null
  },
}
