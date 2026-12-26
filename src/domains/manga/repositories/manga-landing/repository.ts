/**
 * Data access of the manga landing.
 *
 * @module domains/manga/repositories/manga-landing/repository
 * @remarks Every query keeps the `safe` floor: the page is shared by every
 * visitor. `manga_relation` is not used: some of its rows point at an
 * unrelated manga, so adaptations are matched by title.
 */
import { MANGA_MAGAZINE_ROLE } from '@manga/constants'
import { alias, safeAnimeSql, safeMangaSql } from '@people/repositories/shared'
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { sql } from 'drizzle-orm'
import { LANDING_DEMOGRAPHICS, LANDING_MANGA_TYPES } from './constants'
import { list, run } from './run'
import type {
  GroupRow,
  MagazineRow,
  PairRow,
  RankedRow,
  ReadableRow,
} from './types'

const m = alias('m')
const a = alias('a')

export const mangaLandingRepository = {
  /** Best-known works with chapters: how many and in which languages. */
  findReadable: (limit: number): Promise<ReadableRow[]> =>
    run<ReadableRow>(
      '[MANGA_LANDING_READABLE]',
      sql`SELECT m.mal_id AS "malId", m.title,
          (SELECT count(DISTINCT c.number)::int FROM manga_chapter c
            WHERE c.manga_id = m.mal_id) AS chapters,
          (SELECT array_agg(l.language ORDER BY l.total DESC, l.language)
            FROM (SELECT c.language, count(*) AS total FROM manga_chapter c
              WHERE c.manga_id = m.mal_id GROUP BY c.language) l) AS languages
        FROM manga m
        WHERE ${safeMangaSql(m)}
          AND EXISTS (SELECT 1 FROM manga_chapter c WHERE c.manga_id = m.mal_id)
        ORDER BY m.members DESC NULLS LAST, m.mal_id
        LIMIT ${limit}`
    ),

  findDemographics: (): Promise<GroupRow[]> =>
    run<GroupRow>(
      '[MANGA_LANDING_DEMOGRAPHICS]',
      sql`SELECT d.name, count(*)::int AS count,
          (SELECT array_agg(t.mal_id) FROM (
            SELECT x.mal_id FROM manga_demographic xd
              JOIN manga x ON x.mal_id = xd.manga_id
              WHERE xd.demographic_id = d.mal_id AND ${safeMangaSql(alias('x'))}
              ORDER BY x.members DESC NULLS LAST, x.mal_id LIMIT 3) t)
            AS "coverIds"
        FROM demographic d
        JOIN manga_demographic md ON md.demographic_id = d.mal_id
        JOIN manga m ON m.mal_id = md.manga_id
        WHERE d.name IN (${list(LANDING_DEMOGRAPHICS)}) AND ${safeMangaSql(m)}
        GROUP BY d.mal_id, d.name`
    ),

  findTypes: (): Promise<GroupRow[]> =>
    run<GroupRow>(
      '[MANGA_LANDING_TYPES]',
      sql`SELECT m.type AS name, count(*)::int AS count,
          (SELECT array_agg(t.mal_id) FROM (
            SELECT x.mal_id FROM manga x
              WHERE x.type = m.type AND ${safeMangaSql(alias('x'))}
              ORDER BY x.members DESC NULLS LAST, x.mal_id LIMIT 1) t)
            AS "coverIds"
        FROM manga m
        WHERE m.type IN (${list(LANDING_MANGA_TYPES)}) AND ${safeMangaSql(m)}
        GROUP BY m.type`
    ),

  /** Best-rated works, optionally only the finished ones. */
  findRanked: (limit: number, status?: 'finished'): Promise<RankedRow[]> =>
    run<RankedRow>(
      '[MANGA_LANDING_RANKED]',
      sql`SELECT m.mal_id AS "malId", m.title, m.type, m.status, m.year,
          m.chapters, m.volumes, m.score
        FROM manga m
        WHERE ${safeMangaSql(m)} AND m.score IS NOT NULL
          ${status ? sql`AND m.status = ${status}` : sql``}
        ORDER BY m.score DESC NULLS LAST, m.members DESC NULLS LAST, m.mal_id
        LIMIT ${limit}`
    ),

  /** Best-known manga-based anime next to the manga of the same title. */
  findPairs: (limit: number): Promise<PairRow[]> =>
    run<PairRow>(
      '[MANGA_LANDING_PAIRS]',
      sql`WITH top AS (
          SELECT a.mal_id, a.title, a.members FROM anime a
          WHERE a.title <> '' AND a.source ILIKE '%manga%'
            AND ${safeAnimeSql(a)}
          ORDER BY a.members DESC NULLS LAST, a.mal_id
          LIMIT 60
        )
        SELECT p.* FROM (
          SELECT DISTINCT ON (s.manga_id) s.manga_id AS "mangaId",
            s.manga_title AS "mangaTitle", s.anime_id AS "animeId",
            s.anime_title AS "animeTitle", s.members
          FROM (SELECT hit.mal_id AS manga_id, hit.title AS manga_title,
              top.mal_id AS anime_id, top.title AS anime_title, top.members
            FROM top CROSS JOIN LATERAL (
              SELECT m.mal_id, m.title FROM manga m
              WHERE lower(m.title) = lower(top.title) AND ${safeMangaSql(m)}
              ORDER BY m.members DESC NULLS LAST, m.mal_id
              LIMIT 1) hit) s
          ORDER BY s.manga_id, s.members DESC NULLS LAST, s.anime_id
        ) p
        ORDER BY p.members DESC NULLS LAST, p."animeId"
        LIMIT ${limit}`
    ),

  /** Magazines whose series have the most readers. */
  findMagazines: (limit: number): Promise<MagazineRow[]> =>
    run<MagazineRow>(
      '[MANGA_LANDING_MAGAZINES]',
      sql`SELECT mp.producer_id AS "malId", t.title AS name,
          count(*)::int AS count
        FROM manga_producer mp
        JOIN manga m ON m.mal_id = mp.manga_id AND ${safeMangaSql(m)}
        JOIN LATERAL (SELECT pt.title FROM producer_title pt
          WHERE pt.producer_id = mp.producer_id
            AND pt.type = ${DEFAULT_PRODUCER_TITLE_TYPE}
          ORDER BY pt.id LIMIT 1) t ON true
        WHERE mp.role = ${MANGA_MAGAZINE_ROLE}
        GROUP BY mp.producer_id, t.title
        ORDER BY sum(m.members) DESC NULLS LAST, mp.producer_id
        LIMIT ${limit}`
    ),

  /** First credited author of a work. */
  async findAuthor(malId: number): Promise<string | null> {
    const rows = await run<{ name: string }>(
      '[MANGA_LANDING_AUTHOR]',
      sql`SELECT s.name FROM manga_staff ms
        JOIN staff s ON s.mal_id = ms.staff_id
        WHERE ms.manga_id = ${malId}
        ORDER BY s.mal_id LIMIT 1`
    )
    return rows[0]?.name ?? null
  },
}
