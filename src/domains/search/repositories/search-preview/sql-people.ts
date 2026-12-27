/**
 * Preview queries of characters, artists and staff.
 *
 * @module domains/search/repositories/search-preview/sql-people
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { previewArtistIdSql } from '@music/repositories/artist-merge'
import { artistMediaSql } from '@media/repositories/artist-media'
import { staffNamesSql } from '@music/repositories/staff-names'
import { safeMusicFilter } from '@music/repositories/safe-music'
import {
  alias,
  castRoleRankSql,
  safeAnimeSql,
  safeCharacterSql,
} from '@people/repositories/shared'
import {
  SEARCH_PREVIEW_FIRST_LANGUAGES,
  SEARCH_PREVIEW_LIST_LIMIT,
  SEARCH_PREVIEW_NATIVE_NAME_PATTERN,
} from '@search/constants'
import { sql, type SQL } from 'drizzle-orm'
import {
  artistSongsJsonSql,
  displayTitleSql,
  isoDateSql,
  topWorksJsonSql,
} from './helpers'

const a = alias('a')

/** Sort rank of a dub language: Japanese, English, then the rest. */
const languageRankSql = (language: SQL): SQL =>
  sql`CASE ${language} ${sql.join(
    SEARCH_PREVIEW_FIRST_LANGUAGES.map(
      (name, rank) => sql`WHEN ${name} THEN ${rank}`
    ),
    sql` `
  )} ELSE ${SEARCH_PREVIEW_FIRST_LANGUAGES.length} END`

/**
 * One voice actor per dub language (most favorited), Japanese and English
 * first, and the most popular non-adult anime the character appears in.
 * Adult-only characters have no preview (same floor as the character page).
 */
export const characterPreviewSql = (id: number): SQL => sql`
  WITH works AS (
    SELECT DISTINCT a.mal_id, ${displayTitleSql(a)} AS title, a.members
    FROM anime_character ac JOIN anime a ON a.mal_id = ac.anime_id
    WHERE ac.character_id = ${id} AND ${safeAnimeSql(a)}
  ), cast_pick AS (
    SELECT DISTINCT ON (cva.language) cva.language, s.mal_id, s.name
    FROM character_voice_actor cva JOIN staff s ON s.mal_id = cva.staff_id
    WHERE cva.character_id = ${id}
    ORDER BY cva.language, s.favorites DESC NULLS LAST, s.mal_id
  )
  SELECT COALESCE((SELECT json_agg(json_build_object('staffId', v.mal_id,
        'name', v.name, 'language', v.language)
        ORDER BY ${languageRankSql(sql`v.language`)}, v.language)
      FROM cast_pick v), '[]') AS "voiceCast",
    ${topWorksJsonSql(sql`works`, SEARCH_PREVIEW_LIST_LIMIT)} AS appearances
  FROM character
  WHERE character.mal_id = ${id} AND ${safeCharacterSql()}`

/** Song type split and top songs of an artist (safe music only). */
export const artistPreviewSql = (id: number): SQL => {
  const countOf = (code: string) => sql`(SELECT count(DISTINCT music.id)::int
    FROM music_artist ma JOIN music ON music.id = ma.music_id
    WHERE ma.artist_id = ar.id AND music.type = ${code}
      AND ${safeMusicFilter()})`
  return sql`
  SELECT ar.id AS "artistId", ar.mal_id AS "malId", ar.name AS "artistName",
    ${staffNamesSql(sql`ar.mal_id`)} AS staff, ${countOf('OP')} AS "opCount",
    ${artistMediaSql(sql`ar.id`)} AS media,
    ${countOf('ED')} AS "edCount",
    ${artistSongsJsonSql(sql`ar.id`, null, SEARCH_PREVIEW_LIST_LIMIT)}
      AS "topSongs"
  FROM artist ar
  WHERE ar.id = ${previewArtistIdSql(id)}`
}

/**
 * Native name, birthday, role counts, dub languages and best-known characters (main roles
 * of the most popular non-adult anime first) of a person.
 */
export const staffPreviewSql = (id: number): SQL => sql`
  SELECT (SELECT n.name FROM staff_alternative_name n
      WHERE n.staff_id = s.mal_id AND n.name ~ ${SEARCH_PREVIEW_NATIVE_NAME_PATTERN}
      ORDER BY n.id LIMIT 1) AS kanji,
    COALESCE(${isoDateSql(sql`s.date_of_birth`)}, s.birthday) AS birthday,
    (SELECT count(DISTINCT cva.character_id)::int FROM character_voice_actor cva
      WHERE cva.staff_id = s.mal_id) AS "voiceRoles",
    (SELECT count(DISTINCT ast.anime_id)::int FROM anime_staff ast
      WHERE ast.staff_id = s.mal_id) AS credits,
    COALESCE((SELECT array_agg(l.language ORDER BY l.roles DESC, l.language)
      FROM (SELECT cva.language, count(*) AS roles FROM character_voice_actor cva
        WHERE cva.staff_id = s.mal_id GROUP BY cva.language) l),
      '{}') AS languages,
    COALESCE((SELECT json_agg(json_build_object('characterId', k.mal_id,
        'character', k.name, 'animeTitle', k.anime_title)
        ORDER BY k.rank, k.members DESC NULLS LAST, k.mal_id)
      FROM (SELECT * FROM (
        SELECT DISTINCT ON (c.mal_id) c.mal_id, c.name, a.members,
          ${displayTitleSql(a)} AS anime_title,
          ${castRoleRankSql(sql`ac.role`)} AS rank
        FROM character_voice_actor cva
        JOIN character c ON c.mal_id = cva.character_id
        JOIN anime_character ac ON ac.character_id = c.mal_id
        JOIN anime a ON a.mal_id = ac.anime_id
        WHERE cva.staff_id = s.mal_id AND ${safeAnimeSql(a)}
        ORDER BY c.mal_id, rank, a.members DESC NULLS LAST) d
        ORDER BY d.rank, d.members DESC NULLS LAST, d.mal_id
        LIMIT ${SEARCH_PREVIEW_LIST_LIMIT}) k), '[]') AS "knownFor"
  FROM staff s
  WHERE s.mal_id = ${id}`
