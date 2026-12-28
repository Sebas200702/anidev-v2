/**
 * SQL of the manga and anime pairs of the manga landing.
 *
 * @module domains/manga/repositories/manga-landing/pairs-sql
 */
import { alias, safeAnimeSql, safeMangaSql } from '@people/repositories/shared'
import { sql, type SQL } from 'drizzle-orm'

const a = alias('a')
const m = alias('m')

export const pairsSql = (limit: number): SQL =>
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
