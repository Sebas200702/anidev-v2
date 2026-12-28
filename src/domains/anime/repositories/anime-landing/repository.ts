/**
 * Data access of the anime landing.
 *
 * @module domains/anime/repositories/anime-landing/repository
 * @remarks Every query keeps the `safe` floor: the page is shared by every
 * visitor.
 */
import { db } from '@db/client'
import { alias, safeAnimeSql } from '@people/repositories/shared'
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { wrapDb } from '@shared/errors/db-errors'
import { sql, type SQL } from 'drizzle-orm'
import {
  AIRING_STATUS,
  LANDING_FORMATS,
  LANDING_GENRES,
  LANDING_STUDIOS,
} from './constants'
import type {
  AiringRow,
  EpisodeRow,
  FeatureRow,
  FormatRow,
  GenreRow,
  PickRow,
  StudioRow,
} from './types'

const a = alias('a')

const list = (values: readonly string[]): SQL =>
  sql.join(
    values.map((value) => sql`${value}`),
    sql`, `
  )

const run = async <T>(label: string, query: SQL): Promise<T[]> =>
  wrapDb(label, {}, async () => (await db.execute(query)).rows as T[])

export const animeLandingRepository = {
  /** Airing anime that have both a broadcast day and a time. */
  findAiring: (): Promise<AiringRow[]> =>
    run<AiringRow>(
      '[ANIME_LANDING_AIRING]',
      sql`SELECT a.mal_id AS "malId", a.title, a.type, a.score,
          a.broadcast_day AS "broadcastDay",
          a.broadcast_time AS "broadcastTime"
        FROM anime a
        WHERE a.status = ${AIRING_STATUS} AND ${safeAnimeSql(a)}
          AND coalesce(a.broadcast_day, '') <> ''
          AND coalesce(a.broadcast_time, '') <> ''
          AND coalesce(a.broadcast_timezone, 'Asia/Tokyo')
            IN ('', 'Asia/Tokyo')
        ORDER BY a.members DESC NULLS LAST, a.mal_id`
    ),

  /** Title count of each tile genre and the banner of its best-known title. */
  findGenres: (): Promise<GenreRow[]> =>
    run<GenreRow>(
      '[ANIME_LANDING_GENRES]',
      sql`SELECT g.name, count(*)::int AS count,
          (SELECT x.mal_id FROM anime_genre xg
            JOIN anime x ON x.mal_id = xg.anime_id
            WHERE xg.genre_id = g.mal_id AND ${safeAnimeSql(alias('x'))}
              AND EXISTS (SELECT 1 FROM anime_media am
                WHERE am.anime_id = x.mal_id AND am.media_type = 'banner')
            ORDER BY x.members DESC NULLS LAST, x.mal_id LIMIT 1) AS "artId"
        FROM genre g
        JOIN anime_genre ag ON ag.genre_id = g.mal_id
        JOIN anime a ON a.mal_id = ag.anime_id
        WHERE g.name IN (${list(LANDING_GENRES)}) AND ${safeAnimeSql(a)}
        GROUP BY g.mal_id, g.name`
    ),

  findFormats: (): Promise<FormatRow[]> =>
    run<FormatRow>(
      '[ANIME_LANDING_FORMATS]',
      sql`SELECT a.type AS name, count(*)::int AS count
        FROM anime a
        WHERE a.type IN (${list(LANDING_FORMATS)}) AND ${safeAnimeSql(a)}
        GROUP BY a.type`
    ),

  findStudios: (): Promise<StudioRow[]> =>
    run<StudioRow>(
      '[ANIME_LANDING_STUDIOS]',
      sql`SELECT DISTINCT ON (pt.title) pt.producer_id AS "malId",
          pt.title AS name,
          EXISTS (SELECT 1 FROM producer_media pm
            WHERE pm.producer_id = pt.producer_id
              AND pm.media_type = 'logo') AS "hasLogo"
        FROM producer_title pt
        WHERE pt.type = ${DEFAULT_PRODUCER_TITLE_TYPE}
          AND pt.title IN (${list(LANDING_STUDIOS)})
          AND EXISTS (SELECT 1 FROM anime_producer ap
            WHERE ap.producer_id = pt.producer_id AND ap.role = 'studio')
        ORDER BY pt.title, pt.producer_id`
    ),

  /** Id and title of the given episodes, by their unique index. */
  async findEpisodes(
    pairs: readonly { malId: number; number: number }[]
  ): Promise<EpisodeRow[]> {
    if (pairs.length === 0) return []
    const keys = sql.join(
      pairs.map(({ malId, number }) => sql`(${malId}, ${number})`),
      sql`, `
    )
    return run<EpisodeRow>(
      '[ANIME_LANDING_EPISODES]',
      sql`SELECT anime_id AS "animeId", number, id, left(title, 120) AS title
        FROM episode WHERE (anime_id, number) IN (${keys})`
    )
  },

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
