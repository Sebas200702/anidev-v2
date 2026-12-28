/**
 * Query of the manga landing shelf.
 *
 * @module domains/manga/repositories/manga-landing/shelf-sql
 */
import { alias, safeMangaSql } from '@people/repositories/shared'
import { sql, type SQL } from 'drizzle-orm'
import { hasCoverSql } from './run'

const m = alias('m')

/**
 * Best-known works with chapters and a cover, each with the chapter the
 * reader opens first: the lowest of the language with most chapters.
 *
 * @remarks Chapters are read only for the `limit` works that are kept, both
 * steps from the `(manga_id, language, number)` unique index.
 */
export const shelfSql = (limit: number): SQL =>
  sql`SELECT s."malId", s.title, f.id AS "chapterId",
      f.number AS "chapterNumber"
    FROM (SELECT m.mal_id AS "malId", m.title, m.members FROM manga m
      WHERE ${safeMangaSql(m)} AND ${hasCoverSql(m)}
        AND EXISTS (SELECT 1 FROM manga_chapter c
          WHERE c.manga_id = m.mal_id)
      ORDER BY m.members DESC NULLS LAST, m.mal_id
      LIMIT ${limit}) s
    CROSS JOIN LATERAL (SELECT c.language FROM manga_chapter c
      WHERE c.manga_id = s."malId"
      GROUP BY c.language
      ORDER BY count(*) DESC, c.language
      LIMIT 1) l
    CROSS JOIN LATERAL (SELECT c.id, c.number FROM manga_chapter c
      WHERE c.manga_id = s."malId" AND c.language = l.language
      ORDER BY c.number
      LIMIT 1) f
    ORDER BY s.members DESC NULLS LAST, s."malId"`
