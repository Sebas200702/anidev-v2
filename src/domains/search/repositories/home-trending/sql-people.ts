/**
 * Dossier queries of the people catalogs: characters, artists and staff.
 *
 * @module domains/search/repositories/home-trending/sql-people
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { artistMediaSql } from '@media/repositories/artist-media'
import { staffNamesSql } from '@music/repositories/staff-names'
import {
  alias,
  safeAnimeSql,
  safeCharacterSql,
} from '@people/repositories/shared'
import { displayTitleSql } from '@search/repositories/search-preview'
import { inArray, sql, type SQL } from 'drizzle-orm'
import {
  HOME_TRENDING_ARTIST_TOP,
  HOME_TRENDING_COMPANY_TOP,
  HOME_TRENDING_STAFF_KEY_ROLES,
  HOME_TRENDING_VOICE_LANGUAGES,
  HOME_TRENDING_WORKS_LIMIT,
} from './constants'
import { hasPortraitSql, worksJsonSql } from './helpers'

const a = alias('a')

/**
 * Most favorited character with a portrait, with its best-known series,
 * its Japanese and English voices and its anime count. Characters whose
 * every work is adult are never picked (the shared parental floor).
 */
export const characterPickSql = (): SQL => sql`
  SELECT ch.mal_id AS "malId", ch.name, ch.name_kanji AS "nameKanji",
    ch.about, ch.favorites,
    COALESCE((SELECT json_agg(json_build_object('title', s.title,
        'role', s.role) ORDER BY s.rank NULLS LAST) FROM (
      SELECT ${displayTitleSql(a)} AS title, ac.role, a.popularity_rank AS rank
      FROM anime_character ac JOIN anime a ON a.mal_id = ac.anime_id
      WHERE ac.character_id = ch.mal_id AND ${safeAnimeSql(a)}
      ORDER BY a.popularity_rank NULLS LAST
      LIMIT ${HOME_TRENDING_WORKS_LIMIT}) s), '[]') AS series,
    COALESCE((SELECT json_agg(json_build_object('name', s.name,
        'language', cva.language) ORDER BY s.favorites DESC NULLS LAST)
      FROM character_voice_actor cva JOIN staff s ON s.mal_id = cva.staff_id
      WHERE cva.character_id = ch.mal_id
        AND ${inArray(sql`cva.language`, [...HOME_TRENDING_VOICE_LANGUAGES])}),
      '[]') AS voices,
    (SELECT count(DISTINCT ac.anime_id)::int FROM anime_character ac
      WHERE ac.character_id = ch.mal_id) AS appearances
  FROM character ch
  WHERE EXISTS (SELECT 1 FROM character_media cm
    WHERE cm.character_id = ch.mal_id)
    AND ${safeCharacterSql(sql`ch.mal_id`)}
  ORDER BY ch.favorites DESC NULLS LAST, ch.mal_id
  LIMIT 1`

/**
 * Artist with theme songs on the most top {@link HOME_TRENDING_ARTIST_TOP}
 * anime (then the most songs), with one top song per anime.
 *
 * @remarks Ranked by distinct anime, not raw song count: a background-music
 * composer credited on every episode of one show would win otherwise.
 */
export const artistPickSql = (): SQL => sql`
  WITH top AS (
    SELECT ar.id, ar.name, ar.mal_id,
      count(DISTINCT am.music_id)::int AS songs,
      count(DISTINCT am.anime_id)::int AS animes
    FROM artist ar
    JOIN music_artist ma ON ma.artist_id = ar.id
    JOIN anime_music am ON am.music_id = ma.music_id
    JOIN anime a ON a.mal_id = am.anime_id
    WHERE a.popularity_rank BETWEEN 1 AND ${HOME_TRENDING_ARTIST_TOP}
      AND ${safeAnimeSql(a)} AND ar.merged_into IS NULL
    GROUP BY ar.id, ar.name, ar.mal_id
    ORDER BY animes DESC, songs DESC, ar.id LIMIT 1
  )
  SELECT t.id, t.name, t.mal_id AS "staffId", t.songs, t.animes,
    ${hasPortraitSql(sql`t.mal_id`)} AS "hasPortrait",
    ${staffNamesSql(sql`t.mal_id`)} AS staff,
    ${artistMediaSql(sql`t.id`)} AS media,
    COALESCE((SELECT json_agg(json_build_object('title', s.title,
        'animeId', s.mal_id, 'anime', s.anime) ORDER BY s.rank NULLS LAST)
      FROM (SELECT * FROM (
        SELECT DISTINCT ON (a.mal_id) mu.title, a.mal_id,
          ${displayTitleSql(a)} AS anime, a.popularity_rank AS rank
        FROM music_artist ma JOIN music mu ON mu.id = ma.music_id
        JOIN anime_music am ON am.music_id = mu.id
        JOIN anime a ON a.mal_id = am.anime_id
        WHERE ma.artist_id = t.id AND ${safeAnimeSql(a)}
        ORDER BY a.mal_id, mu.type DESC, am.sequence NULLS LAST) d
        ORDER BY d.rank NULLS LAST
        LIMIT ${HOME_TRENDING_WORKS_LIMIT}) s), '[]') AS "topSongs"
  FROM top t`

/**
 * Person with a portrait holding the most key creative credits
 * ({@link HOME_TRENDING_STAFF_KEY_ROLES}) on the top anime, with those roles
 * and their best-known credited anime.
 *
 * @remarks `anime_staff.role` is a comma list (`Director, Storyboard`), so
 * it is split before matching.
 */
export const staffPickSql = (): SQL => sql`
  WITH credits AS (
    SELECT st.staff_id, st.anime_id,
      trim(split_part(r.role, ' (', 1)) AS role
    FROM anime_staff st JOIN anime a ON a.mal_id = st.anime_id
    CROSS JOIN LATERAL regexp_split_to_table(st.role, ',\\s*') AS r(role)
    WHERE a.popularity_rank BETWEEN 1 AND ${HOME_TRENDING_COMPANY_TOP}
      AND ${safeAnimeSql(a)}
  ), key_credits AS (
    SELECT * FROM credits
    WHERE ${inArray(sql`role`, [...HOME_TRENDING_STAFF_KEY_ROLES])}
  ), top AS (
    SELECT k.staff_id, count(DISTINCT k.anime_id)::int AS credits,
      string_agg(DISTINCT k.role, ', ') AS roles
    FROM key_credits k JOIN staff s ON s.mal_id = k.staff_id
    WHERE ${hasPortraitSql(sql`k.staff_id`)}
    GROUP BY k.staff_id, s.favorites
    ORDER BY credits DESC, s.favorites DESC NULLS LAST, k.staff_id LIMIT 1
  )
  SELECT s.mal_id AS "malId", s.name, t.roles, t.credits,
    ${worksJsonSql(sql`
      SELECT DISTINCT a.mal_id, ${displayTitleSql(a)} AS title,
        a.popularity_rank AS rank
      FROM key_credits k JOIN anime a ON a.mal_id = k.anime_id
      WHERE k.staff_id = t.staff_id
      ORDER BY rank LIMIT ${HOME_TRENDING_WORKS_LIMIT}`)} AS works
  FROM top t JOIN staff s ON s.mal_id = t.staff_id`
