/**
 * Narrow batched reads of the product landing pool.
 *
 * @module domains/search/repositories/welcome/repository
 */
import { db } from '@db/client'
import { alias, safeMangaSql } from '@people/repositories/shared'
import { wrapDb } from '@shared/errors/db-errors'
import { sql, type SQL } from 'drizzle-orm'
import type { WelcomeMangaRow, WelcomeThemeRow } from './types'

const m = alias('m')

const list = (ids: readonly number[]): SQL =>
  sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `
  )

const read = <T>(label: string, query: SQL): Promise<T[]> =>
  wrapDb(label, {}, async () => (await db.execute(query)).rows as T[])

export const welcomeRepository = {
  /**
   * The source manga of many anime at once, with what the landing says about
   * it.
   *
   * @remarks Same rule as `animeSourceMangaRepository.findSourceManga`, held
   * to it by `welcome-repository.integration.test.ts`.
   */
  findSourceMangas: async (
    animeIds: readonly number[]
  ): Promise<WelcomeMangaRow[]> =>
    animeIds.length === 0
      ? []
      : read<WelcomeMangaRow>(
          '[WELCOME_SOURCE_MANGAS]',
          sql`SELECT a.mal_id AS "animeId", hit.mal_id AS "malId", hit.title,
              hit.year, hit.volumes
            FROM anime a CROSS JOIN LATERAL (SELECT * FROM (
              (SELECT m.mal_id, m.title, m.year, m.volumes, m.members
                FROM manga m
                WHERE a.title <> '' AND lower(m.title) = lower(a.title)
                  AND ${safeMangaSql(m)}
                ORDER BY m.members DESC NULLS LAST, m.mal_id
                LIMIT 1)
              UNION ALL
              (SELECT m.mal_id, m.title, m.year, m.volumes, m.members
                FROM manga m
                WHERE a.title_english <> ''
                  AND lower(m.title_english) = lower(a.title_english)
                  AND ${safeMangaSql(m)}
                ORDER BY m.members DESC NULLS LAST, m.mal_id
                LIMIT 1)) hits
              ORDER BY members DESC NULLS LAST, mal_id
              LIMIT 1) hit
            WHERE a.mal_id IN (${list(animeIds)}) AND a.source ILIKE '%manga%'`
        ),

  /** Openings and endings of many anime, each anime in theme order. */
  findThemes: async (
    animeIds: readonly number[]
  ): Promise<WelcomeThemeRow[]> =>
    animeIds.length === 0
      ? []
      : read<WelcomeThemeRow>(
          '[WELCOME_THEMES]',
          sql`SELECT am.anime_id AS "animeId", mu.id, mu.title, mu.type,
              am.sequence, am.episodes
            FROM anime_music am JOIN music mu ON mu.id = am.music_id
            WHERE am.anime_id IN (${list(animeIds)})
              AND mu.type IN ('OP', 'ED')
            ORDER BY am.anime_id, am.sequence ASC NULLS LAST, mu.id`
        ),
}
