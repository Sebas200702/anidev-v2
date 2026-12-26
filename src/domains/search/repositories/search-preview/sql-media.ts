/**
 * Preview queries of the media catalogs: anime, manga and music.
 *
 * @module domains/search/repositories/search-preview/sql-media
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { safeMusicFilter } from '@music/repositories/safe-music'
import { alias, safeAnimeSql, safeMangaSql } from '@people/repositories/shared'
import {
  SEARCH_PREVIEW_LIST_LIMIT,
  SEARCH_PREVIEW_MANGA_SOURCE_PATTERN,
  SEARCH_PREVIEW_MORE_BY_ARTIST_LIMIT,
} from '@search/constants'
import { sql, type SQL } from 'drizzle-orm'
import {
  artistSongsJsonSql,
  displayTitleSql,
  genresSql,
  isoDateSql,
} from './helpers'

const a = alias('a')
const m = alias('m')

/** Synopsis, genres, airing dates and rating facts of a non-adult anime. */
export const animePreviewSql = (id: number): SQL => sql`
  SELECT a.synopsis, ${genresSql('anime', sql`a.mal_id`)} AS genres,
    a.title_japanese AS "titleJapanese", a.duration, a.source, a.rating,
    a.scored_by AS "scoredBy",
    ${isoDateSql(sql`a.aired_from`)} AS "airedFrom",
    ${isoDateSql(sql`a.aired_to`)} AS "airedTo",
    a.broadcast_day AS "broadcastDay"
  FROM anime a
  WHERE a.mal_id = ${id} AND ${safeAnimeSql(a)}`

/**
 * Synopsis, genres, authors, publication and popularity of a non-adult
 * manga, plus its anime adaptation.
 *
 * @remarks
 * `manga_relation` only links manga to manga, so the adaptation is the most
 * popular non-adult anime with the same romaji (or English) title whose
 * source is a manga.
 */
export const mangaPreviewSql = (id: number): SQL => sql`
  SELECT m.synopsis, ${genresSql('manga', sql`m.mal_id`)} AS genres,
    COALESCE((SELECT json_agg(au.name) FROM (
      SELECT s.name FROM manga_staff ms JOIN staff s ON s.mal_id = ms.staff_id
      WHERE ms.manga_id = m.mal_id GROUP BY s.mal_id, s.name
      ORDER BY s.mal_id LIMIT ${SEARCH_PREVIEW_LIST_LIMIT}) au), '[]')
      AS authors,
    ${isoDateSql(sql`m.published_from`)} AS "publishedFrom",
    ${isoDateSql(sql`m.published_to`)} AS "publishedTo",
    m.members, m.popularity_rank AS "popularityRank",
    (SELECT json_build_object('malId', a.mal_id, 'title', ${displayTitleSql(a)})
      FROM anime a
      WHERE (lower(a.title) = lower(m.title)
          OR lower(a.title_english) = lower(m.title_english))
        AND a.source ILIKE ${SEARCH_PREVIEW_MANGA_SOURCE_PATTERN}
        AND ${safeAnimeSql(a)}
      ORDER BY a.members DESC NULLS LAST, a.mal_id LIMIT 1) AS adaptation
  FROM manga m
  WHERE m.mal_id = ${id} AND ${safeMangaSql(m)}`

/**
 * Anime, episodes, store links and first artist of a song, with other songs
 * of that artist (other anime only), behind {@link safeMusicFilter}.
 */
export const musicPreviewSql = (id: number): SQL => sql`
  WITH artist_pick AS (
    SELECT ar.id, ar.name FROM music_artist ma
    JOIN artist ar ON ar.id = ma.artist_id
    WHERE ma.music_id = ${id} ORDER BY ar.id LIMIT 1
  ), anime_pick AS (
    SELECT a.mal_id, a.title, am.sequence, am.episodes FROM anime_music am
    JOIN anime a ON a.mal_id = am.anime_id
    WHERE am.music_id = ${id} AND ${safeAnimeSql(a)}
    ORDER BY a.members DESC NULLS LAST, a.mal_id LIMIT 1
  )
  SELECT music.type AS "typeCode",
    (SELECT json_build_object('malId', u.mal_id, 'title', u.title)
      FROM anime_pick u) AS anime,
    (SELECT u.sequence FROM anime_pick u) AS sequence,
    (SELECT u.episodes FROM anime_pick u) AS episodes,
    COALESCE((SELECT json_agg(json_build_object('provider', st.provider,
        'url', st.url) ORDER BY st.id)
      FROM music_stream st WHERE st.music_id = music.id), '[]') AS streams,
    (SELECT row_to_json(ap) FROM artist_pick ap) AS artist,
    ${artistSongsJsonSql(
      sql`(SELECT ap.id FROM artist_pick ap)`,
      id,
      SEARCH_PREVIEW_MORE_BY_ARTIST_LIMIT
    )} AS "moreByArtist"
  FROM music
  WHERE music.id = ${id} AND ${safeMusicFilter()}`
