/**
 * SQL fragments shared by the preview queries.
 *
 * @module domains/search/repositories/search-preview/helpers
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { alias, safeAnimeSql } from '@people/repositories/shared/sql'
import { safeMusicFilter } from '@music/repositories/safe-music'
import { sql, type SQL } from 'drizzle-orm'

/** `YYYY-MM-DD` of a timestamp column (UTC), or `NULL`. */
export const isoDateSql = (column: SQL): SQL =>
  sql`to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`

/** English title when present, else the romaji one. */
export const displayTitleSql = (table: SQL): SQL =>
  sql`COALESCE(NULLIF(${table}.title_english, ''), ${table}.title)`

/** Sorted distinct genre names of a work (`anime_genre` / `manga_genre`). */
export const genresSql = (link: 'anime' | 'manga', id: SQL): SQL => {
  const table = sql.raw(`${link}_genre`)
  const column = sql.raw(`${link}_id`)
  return sql`COALESCE((SELECT to_json(array_agg(DISTINCT g.name))
    FROM ${table} lg JOIN genre g ON g.mal_id = lg.genre_id
    WHERE lg.${column} = ${id}), '[]')`
}

/**
 * JSON array of `{ malId, title }` of a `works` CTE (`mal_id`, `title`,
 * `members`), most `members` first.
 */
export const topWorksJsonSql = (works: SQL, limit: number): SQL => sql`
  COALESCE((SELECT json_agg(json_build_object('malId', w.mal_id,
      'title', w.title) ORDER BY w.members DESC NULLS LAST, w.mal_id)
    FROM (SELECT * FROM ${works}
      ORDER BY members DESC NULLS LAST, mal_id LIMIT ${limit}) w), '[]')`

/**
 * JSON array of an artist's songs, one per anime (lowest `music.id`), most
 * popular anime first, behind the anime and {@link safeMusicFilter} floors,
 * playable songs only (a `music_version` row).
 *
 * @param artistId - Expression of the `artist.id`
 * @param exclude - `music.id` whose anime are skipped (the previewed song)
 * @param limit - Max songs
 */
export const artistSongsJsonSql = (
  artistId: SQL,
  exclude: number | null,
  limit: number
): SQL => sql`
  COALESCE((SELECT json_agg(json_build_object('id', s.id, 'title', s.title,
      'typeCode', s.type, 'animeTitle', s.anime_title)
      ORDER BY s.members DESC NULLS LAST, s.id)
    FROM (SELECT * FROM (
      SELECT DISTINCT ON (a.mal_id) music.id, music.title, music.type,
        a.title AS anime_title, a.members
      FROM music_artist ma JOIN music ON music.id = ma.music_id
      JOIN anime_music am ON am.music_id = music.id
      JOIN anime a ON a.mal_id = am.anime_id
      WHERE ma.artist_id = ${artistId} AND music.title IS NOT NULL
        AND ${safeAnimeSql(alias('a'))} AND ${safeMusicFilter()}
        -- Playable only: a song needs a theme version to play.
        AND EXISTS (SELECT 1 FROM music_version mv WHERE mv.music_id = music.id)
        ${
          exclude === null
            ? sql``
            : sql`AND a.mal_id NOT IN (SELECT x.anime_id FROM anime_music x
          WHERE x.music_id = ${exclude})`
        }
      ORDER BY a.mal_id, music.id) d
      ORDER BY d.members DESC NULLS LAST, d.id LIMIT ${limit}) s), '[]')`
