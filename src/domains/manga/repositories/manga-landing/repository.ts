/**
 * Data access of the manga landing.
 *
 * @module domains/manga/repositories/manga-landing/repository
 * @remarks Every query keeps the `safe` floor: the page is shared by every
 * visitor. `manga_relation` is not used: some of its rows point at an
 * unrelated manga, so adaptations are matched by title.
 */
import { mangaDemographicLinksSql } from '@manga/repositories/shared'
import { alias, safeAnimeSql, safeMangaSql } from '@people/repositories/shared'
import { sql } from 'drizzle-orm'
import { LANDING_DEMOGRAPHICS, LANDING_MANGA_TYPES } from './constants'
import { magazinesSql } from './magazines-sql'
import { hasCoverSql, list, run } from './run'
import type {
  ChapterNumberRow,
  GroupRow,
  MagazineRow,
  PairRow,
  RankedRow,
  ReadableRow,
  ShelfRow,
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

  /**
   * Best-known works with chapters and a cover, each with the chapter the
   * reader opens first: the lowest of the language with most chapters.
   *
   * @remarks Chapters are read only for the `limit` works that are kept.
   */
  findShelf: (limit: number): Promise<ShelfRow[]> =>
    run<ShelfRow>(
      '[MANGA_LANDING_SHELF]',
      sql`SELECT s."malId", s.title, f.id AS "chapterId",
          f.number AS "chapterNumber"
        FROM (SELECT m.mal_id AS "malId", m.title, m.members FROM manga m
          WHERE ${safeMangaSql(m)} AND ${hasCoverSql(m)}
            AND EXISTS (SELECT 1 FROM manga_chapter c
              WHERE c.manga_id = m.mal_id)
          ORDER BY m.members DESC NULLS LAST, m.mal_id
          LIMIT ${limit}) s
        CROSS JOIN LATERAL (SELECT c.id, c.number FROM manga_chapter c
          WHERE c.manga_id = s."malId"
          ORDER BY count(*) OVER (PARTITION BY c.language) DESC, c.language,
            c.number, c.id
          LIMIT 1) f
        ORDER BY s.members DESC NULLS LAST, s."malId"`
    ),

  findDemographics: (): Promise<GroupRow[]> => {
    const links = mangaDemographicLinksSql(
      (name) => sql`${name} IN (${list(LANDING_DEMOGRAPHICS)})`
    )
    return run<GroupRow>(
      '[MANGA_LANDING_DEMOGRAPHICS]',
      sql`SELECT l.name, count(*)::int AS count,
          (array_agg(m.mal_id ORDER BY m.members DESC NULLS LAST, m.mal_id)
            FILTER (WHERE ${hasCoverSql(m)}))[1:3] AS "coverIds"
        FROM (${links}) l
        JOIN manga m ON m.mal_id = l.manga_id
        WHERE ${safeMangaSql(m)}
        GROUP BY l.name`
    )
  },

  findTypes: (): Promise<GroupRow[]> =>
    run<GroupRow>(
      '[MANGA_LANDING_TYPES]',
      sql`SELECT m.type AS name, count(*)::int AS count,
          (SELECT array_agg(t.mal_id) FROM (
            SELECT x.mal_id FROM manga x
              WHERE x.type = m.type AND ${safeMangaSql(alias('x'))}
                AND ${hasCoverSql(alias('x'))}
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
    run<MagazineRow>('[MANGA_LANDING_MAGAZINES]', magazinesSql(limit)),

  /** Highest chapter number each work published on the given date. */
  async findChapterNumbers(
    pairs: readonly { malId: number; date: string }[]
  ): Promise<ChapterNumberRow[]> {
    if (pairs.length === 0) return []
    const keys = sql.join(
      pairs.map(({ malId, date }) => sql`(${malId}, ${date}::date)`),
      sql`, `
    )
    return run<ChapterNumberRow>(
      '[MANGA_LANDING_CHAPTER_NUMBERS]',
      sql`SELECT manga_id AS "malId",
          to_char(published_at, 'YYYY-MM-DD') AS date,
          max(number)::text AS number
        FROM manga_chapter_info
        WHERE (manga_id, published_at) IN (${keys})
        GROUP BY manga_id, published_at`
    )
  },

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
