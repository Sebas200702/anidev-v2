/**
 * Data access of the music landing.
 *
 * @module domains/music/repositories/music-landing/repository
 * @remarks Every query keeps the `safe` floor on both the theme and its
 * anime: the page is shared by every visitor.
 */
import { db } from '@db/client'
import { music } from '@db/schemas/music'
import { alias, safeAnimeSql } from '@people/repositories/shared'
import { wrapDb } from '@shared/errors/db-errors'
import { getTableColumns, inArray, sql, type SQL } from 'drizzle-orm'
import { playableTrackFilter } from '@music/repositories/system-playlist-tracks'
import type { AnimeThemeRow, IdRow, YearRow } from './types'

const a = alias('a')

/** A theme with a file to play that is not adult, by its `music` row. */
const listed = sql`mu.is_safe AND EXISTS
  (SELECT 1 FROM music_version v WHERE v.music_id = mu.id)`

const run = async <T>(label: string, query: SQL): Promise<T[]> =>
  wrapDb(label, {}, async () => (await db.execute(query)).rows as T[])

export const musicLandingRepository = {
  /** Best-known openings or endings, the first of each anime. */
  findTop: (type: 'OP' | 'ED', limit: number): Promise<IdRow[]> =>
    run<IdRow>(
      '[MUSIC_LANDING_TOP]',
      sql`SELECT t.id FROM (
          SELECT DISTINCT ON (am.anime_id) mu.id, mu.popularity
          FROM anime_music am
          JOIN music mu ON mu.id = am.music_id
          JOIN anime a ON a.mal_id = am.anime_id
          WHERE mu.type = ${type} AND ${listed} AND ${safeAnimeSql(a)}
          ORDER BY am.anime_id, am.sequence NULLS LAST, mu.id) t
        GROUP BY t.id
        ORDER BY max(t.popularity) DESC NULLS LAST, t.id
        LIMIT ${limit}`
    ),

  /** Openings and endings of a season's anime, the best known first. */
  findSeason: (season: string, year: number, limit: number): Promise<IdRow[]> =>
    run<IdRow>(
      '[MUSIC_LANDING_SEASON]',
      sql`SELECT mu.id FROM anime a
        JOIN anime_music am ON am.anime_id = a.mal_id
        JOIN music mu ON mu.id = am.music_id
        WHERE a.season = ${season} AND a.year = ${year}
          AND mu.type IN ('OP', 'ED') AND ${listed} AND ${safeAnimeSql(a)}
        GROUP BY mu.id
        ORDER BY max(a.members) DESC NULLS LAST, mu.popularity DESC NULLS LAST,
          mu.id
        LIMIT ${limit}`
    ),

  /** The most followed anime with themes, up to three of each kind. */
  findByAnime: (limit: number): Promise<AnimeThemeRow[]> =>
    run<AnimeThemeRow>(
      '[MUSIC_LANDING_BY_ANIME]',
      sql`WITH top AS (
          SELECT a.mal_id, a.title, a.members FROM anime a
          WHERE ${safeAnimeSql(a)} AND EXISTS (
            SELECT 1 FROM anime_music am JOIN music mu ON mu.id = am.music_id
            WHERE am.anime_id = a.mal_id AND mu.type IN ('OP', 'ED')
              AND ${listed})
          ORDER BY a.members DESC NULLS LAST, a.mal_id
          LIMIT ${limit}
        ), themes AS (
          SELECT top.mal_id AS anime_id, top.title, top.members, mu.id, mu.type,
            row_number() OVER (PARTITION BY top.mal_id, mu.type
              ORDER BY am.sequence NULLS LAST, mu.id)::int AS number,
            count(*) OVER (PARTITION BY top.mal_id)::int AS total
          FROM top
          JOIN anime_music am ON am.anime_id = top.mal_id
          JOIN music mu ON mu.id = am.music_id
          WHERE mu.type IN ('OP', 'ED') AND ${listed}
        )
        SELECT anime_id AS "animeId", title, total, id, type, number
        FROM themes WHERE number <= 3
        ORDER BY members DESC NULLS LAST, anime_id, type DESC, number`
    ),

  /** Theme count and best-known opening of the latest anime years. */
  findYears: (lastYear: number, limit: number): Promise<YearRow[]> =>
    run<YearRow>(
      '[MUSIC_LANDING_YEARS]',
      sql`WITH themes AS (
          SELECT DISTINCT a.year, mu.id, mu.type, mu.popularity
          FROM anime a
          JOIN anime_music am ON am.anime_id = a.mal_id
          JOIN music mu ON mu.id = am.music_id
          WHERE a.year <= ${lastYear} AND mu.type IN ('OP', 'ED')
            AND ${listed} AND ${safeAnimeSql(a)}
        )
        SELECT year, count(*)::int AS total,
          (array_agg(id ORDER BY popularity DESC NULLS LAST, id)
            FILTER (WHERE type = 'OP'))[1] AS "leadId"
        FROM themes
        GROUP BY year
        ORDER BY year DESC
        LIMIT ${limit}`
    ),

  /** The `music` rows of the ids, shaped for the card mapper. */
  async findRows(ids: number[]) {
    if (ids.length === 0) return []
    return wrapDb('[MUSIC_LANDING_ROWS]', {}, () =>
      db
        .select({
          ...getTableColumns(music),
          isPlayable: sql<boolean>`${playableTrackFilter()}`,
        })
        .from(music)
        .where(inArray(music.id, ids))
    )
  },
}
