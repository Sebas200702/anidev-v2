/**
 * Dossier queries of the companies: anime studios and manga magazines.
 *
 * @module domains/search/repositories/home-trending/sql-companies
 * @remarks
 * Every value is a bound parameter; nothing is interpolated. A `producer` id
 * can name both an anime company and a manga magazine (see
 * `search-producers/titles.ts`), so each pick reads only its own titles.
 */
import { alias, safeAnimeSql, safeMangaSql } from '@people/repositories/shared'
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { SEARCH_PREVIEW_STUDIO_ROLE } from '@search/constants'
import { displayTitleSql } from '@search/repositories/search-preview'
import {
  hasMagazineLogoSql,
  isMagazineTitleSql,
} from '@search/repositories/search-producers'
import { sql, type SQL } from 'drizzle-orm'
import {
  HOME_TRENDING_COMPANY_TOP,
  HOME_TRENDING_LOGO_MEDIA_TYPE,
  HOME_TRENDING_WORKS_LIMIT,
} from './constants'
import { worksJsonSql } from './helpers'

const a = alias('a')
const m = alias('m')
const pt = alias('pt')

/**
 * Studio credited on the most top {@link HOME_TRENDING_COMPANY_TOP} anime,
 * with its company name, founding date, logo flag, total titles and most
 * popular works.
 */
export const studioPickSql = (): SQL => sql`
  WITH credits AS (
    SELECT DISTINCT ap.producer_id, a.mal_id, ${displayTitleSql(a)} AS title,
      a.popularity_rank AS rank
    FROM anime_producer ap JOIN anime a ON a.mal_id = ap.anime_id
    WHERE ap.role = ${SEARCH_PREVIEW_STUDIO_ROLE} AND ${safeAnimeSql(a)}
  ), top AS (
    SELECT producer_id, count(*)::int AS in_top FROM credits
    WHERE rank BETWEEN 1 AND ${HOME_TRENDING_COMPANY_TOP}
    GROUP BY producer_id ORDER BY in_top DESC, producer_id LIMIT 1
  )
  SELECT p.mal_id AS "malId", p.established, t.in_top AS "inTop",
    (SELECT pt.title FROM producer_title pt
      WHERE pt.producer_id = p.mal_id AND NOT ${isMagazineTitleSql(pt)}
      ORDER BY (pt.type <> ${DEFAULT_PRODUCER_TITLE_TYPE}), pt.id
      LIMIT 1) AS title,
    EXISTS (SELECT 1 FROM producer_media pm WHERE pm.producer_id = p.mal_id
      AND pm.media_type = ${HOME_TRENDING_LOGO_MEDIA_TYPE}) AS "hasLogo",
    (SELECT count(*)::int FROM credits c
      WHERE c.producer_id = p.mal_id) AS titles,
    ${worksJsonSql(sql`SELECT c.mal_id, c.title, c.rank FROM credits c
      WHERE c.producer_id = p.mal_id AND c.rank > 0
      ORDER BY c.rank LIMIT ${HOME_TRENDING_WORKS_LIMIT}`)} AS works
  FROM top t JOIN producer p ON p.mal_id = t.producer_id`

/**
 * Magazine (`manga.serialization`) running the most top
 * {@link HOME_TRENDING_COMPANY_TOP} manga, with its producer id (when a
 * `producer_title` names it as a magazine), total series and top works.
 */
export const magazinePickSql = (): SQL => sql`
  WITH series AS (
    SELECT m.mal_id, m.serialization, ${displayTitleSql(m)} AS title,
      m.popularity_rank AS rank
    FROM manga m
    WHERE m.serialization IS NOT NULL AND ${safeMangaSql(m)}
  ), top AS (
    SELECT serialization AS title, count(*)::int AS in_top FROM series
    WHERE rank BETWEEN 1 AND ${HOME_TRENDING_COMPANY_TOP}
    GROUP BY serialization ORDER BY in_top DESC, serialization LIMIT 1
  )
  SELECT picked.*, ${hasMagazineLogoSql(sql`picked."magazineId"`)}
  FROM (SELECT t.title, t.in_top AS "inTop",
    (SELECT pt.producer_id FROM producer_title pt
      LEFT JOIN magazine mg ON mg.mal_id = pt.producer_id
      WHERE pt.title = t.title AND ${isMagazineTitleSql(pt)}
      -- Two ids can carry the title: the one whose own name it is wins.
      ORDER BY (mg.name = t.title) IS NOT TRUE, pt.producer_id LIMIT 1) AS "magazineId",
    (SELECT count(*)::int FROM series s
      WHERE s.serialization = t.title) AS series,
    ${worksJsonSql(sql`SELECT s.mal_id, s.title, s.rank FROM series s
      WHERE s.serialization = t.title AND s.rank > 0
      ORDER BY s.rank LIMIT ${HOME_TRENDING_WORKS_LIMIT}`)} AS works
  FROM top t) picked`
