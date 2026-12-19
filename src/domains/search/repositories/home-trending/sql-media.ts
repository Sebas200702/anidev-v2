/**
 * Dossier queries of the media catalogs: anime, manga and music.
 *
 * @module domains/search/repositories/home-trending/sql-media
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import {
  alias,
  safeAnimeSql,
  safeMangaSql,
} from '@people/repositories/shared/sql'
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { SEARCH_PREVIEW_STUDIO_ROLE } from '@search/constants'
import { displayTitleSql } from '@search/repositories/search-preview/helpers'
import { isMagazineTitleSql } from '@search/repositories/search-producers/titles'
import { sql, type SQL } from 'drizzle-orm'
import {
  HOME_TRENDING_AIRING_STATUS,
  HOME_TRENDING_AUTHORS_LIMIT,
  HOME_TRENDING_BANNER_MEDIA_TYPE,
  HOME_TRENDING_OPENING_TYPE,
  HOME_TRENDING_PUBLISHING_STATUS,
} from './constants'

const a = alias('a')
const m = alias('m')

/**
 * `Default` company titles of the anime's studios. A producer id can also
 * name a manga magazine, so magazine titles are skipped.
 */
const studioTitleSql = sql`(SELECT string_agg(pt.title, ', ' ORDER BY pt.id)
  FROM anime_producer ap
  JOIN producer_title pt ON pt.producer_id = ap.producer_id
    AND pt.type = ${DEFAULT_PRODUCER_TITLE_TYPE}
  WHERE ap.anime_id = a.mal_id AND ap.role = ${SEARCH_PREVIEW_STUDIO_ROLE}
    AND NOT ${isMagazineTitleSql(alias('pt'))})`

/**
 * Most popular non-adult anime with a banner, airing ones first (so it
 * falls back to the most popular overall when nothing airs).
 */
export const animePickSql = (): SQL => sql`
  SELECT a.mal_id AS "malId", a.title, a.title_english AS "titleEnglish",
    a.title_japanese AS "titleJapanese",
    a.type, a.episodes, a.season, a.year, ${studioTitleSql} AS studio,
    a.source, a.score, a.status, a.members, a.synopsis
  FROM anime a
  WHERE ${safeAnimeSql(a)} AND a.popularity_rank > 0
    AND EXISTS (SELECT 1 FROM anime_media am WHERE am.anime_id = a.mal_id
      AND am.media_type = ${HOME_TRENDING_BANNER_MEDIA_TYPE})
  ORDER BY (a.status = ${HOME_TRENDING_AIRING_STATUS}) DESC NULLS LAST,
    a.popularity_rank
  LIMIT 1`

/**
 * Most popular non-adult manga, publishing ones first, with its first
 * authors (MAL "Family, Given" names).
 */
export const mangaPickSql = (): SQL => sql`
  SELECT m.mal_id AS "malId", m.title, m.title_english AS "titleEnglish",
    m.title_japanese AS "titleJapanese",
    m.type, m.serialization, m.year, m.chapters, m.volumes, m.score,
    m.status, m.members, m.synopsis,
    COALESCE((SELECT json_agg(au.name ORDER BY au.mal_id) FROM (
      SELECT DISTINCT s.mal_id, s.name FROM manga_staff ms
      JOIN staff s ON s.mal_id = ms.staff_id WHERE ms.manga_id = m.mal_id
      ORDER BY s.mal_id LIMIT ${HOME_TRENDING_AUTHORS_LIMIT}) au), '[]')
      AS authors
  FROM manga m
  WHERE m.popularity_rank > 0 AND ${safeMangaSql(m)}
  ORDER BY (m.status = ${HOME_TRENDING_PUBLISHING_STATUS}) DESC NULLS LAST,
    m.popularity_rank
  LIMIT 1`

/** First opening of anime `animeId`, with its artists and anime facts. */
export const musicPickSql = (animeId: number): SQL => sql`
  SELECT mu.id, mu.title, am.sequence, am.episodes,
    extract(year FROM mu.release_date)::int AS "releaseYear",
    a.mal_id AS "animeId", ${displayTitleSql(a)} AS anime,
    a.year AS "animeYear", a.members,
    COALESCE((SELECT json_agg(ar.name ORDER BY ar.id) FROM music_artist ma
      JOIN artist ar ON ar.id = ma.artist_id
      WHERE ma.music_id = mu.id), '[]') AS artists
  FROM anime_music am
  JOIN music mu ON mu.id = am.music_id
  JOIN anime a ON a.mal_id = am.anime_id
  WHERE mu.type = ${HOME_TRENDING_OPENING_TYPE} AND a.mal_id = ${animeId}
  ORDER BY am.sequence NULLS LAST, mu.id
  LIMIT 1`
