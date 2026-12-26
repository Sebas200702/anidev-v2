/**
 * Batched enrichment queries of the character, staff and artist cards.
 *
 * @module domains/search/repositories/search-enrichment/sql-people
 * @remarks Every value is a bound parameter; each query reads one whole page.
 */
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { musicArtist } from '@db/schemas/music-relations'
import { safeMusicFilter } from '@music/repositories/safe-music'
import {
  alias,
  castRoleRankSql,
  safeAnimeSql,
} from '@people/repositories/shared'
import { SEARCH_CARD_VOICE_LANGUAGES } from '@search/constants'
import { inArray, sql, type SQL } from 'drizzle-orm'

/**
 * Role rank, distinct appearances and most popular (highest `members`)
 * appearance over the non-adult anime of each character, plus its most
 * favorited Japanese and English voice actor.
 */
export const characterEnrichmentSql = (ids: number[]): SQL => {
  const characterIds = inArray(sql`c.mal_id`, ids)
  return sql`
  WITH ac AS (
    SELECT ac.character_id, ac.role, a.mal_id, a.title, a.members
    FROM anime_character ac JOIN anime a ON a.mal_id = ac.anime_id
    WHERE ${inArray(sql`ac.character_id`, ids)} AND ${safeAnimeSql(alias('a'))}
  ), roles AS (
    SELECT character_id, min(${castRoleRankSql(sql`role`)})::int AS rank,
      count(DISTINCT mal_id)::int AS total
    FROM ac GROUP BY character_id
  ), top AS (
    SELECT DISTINCT ON (character_id) character_id, mal_id, title FROM ac
    ORDER BY character_id, members DESC NULLS LAST, mal_id
  ), va AS (
    SELECT DISTINCT ON (cva.character_id, cva.language)
      cva.character_id, cva.language, s.name, s.mal_id AS staff_id
    FROM character_voice_actor cva JOIN staff s ON s.mal_id = cva.staff_id
    WHERE ${inArray(sql`cva.character_id`, ids)}
      AND ${inArray(sql`cva.language`, [...SEARCH_CARD_VOICE_LANGUAGES])}
    ORDER BY cva.character_id, cva.language, s.favorites DESC NULLS LAST,
      s.mal_id
  )
  SELECT c.mal_id AS "malId", r.rank AS "roleRank",
    COALESCE(r.total, 0) AS "animeCount",
    t.mal_id AS "animeMalId", t.title AS "animeTitle",
    COALESCE((SELECT json_agg(json_build_object(
        'name', v.name, 'language', v.language, 'staffId', v.staff_id))
      FROM va v WHERE v.character_id = c.mal_id), '[]') AS "voiceActors"
  FROM character c
  LEFT JOIN roles r ON r.character_id = c.mal_id
  LEFT JOIN top t ON t.character_id = c.mal_id
  WHERE ${characterIds}`
}

/**
 * Birthday (`date_of_birth` as `YYYY-MM-DD`, else the raw `birthday` text),
 * distinct voiced characters and distinct anime staff credits of each person.
 */
export const staffEnrichmentSql = (ids: number[]): SQL => {
  const staffIds = inArray(sql`s.mal_id`, ids)
  return sql`
  SELECT s.mal_id AS "malId",
    COALESCE(to_char(s.date_of_birth AT TIME ZONE 'UTC', 'YYYY-MM-DD'),
      s.birthday) AS birthday,
    (SELECT count(DISTINCT cva.character_id)::int FROM character_voice_actor cva
      WHERE cva.staff_id = s.mal_id) AS "voiceRoles",
    (SELECT count(DISTINCT ast.anime_id)::int FROM anime_staff ast
      WHERE ast.staff_id = s.mal_id) AS credits
  FROM staff s
  WHERE ${staffIds}`
}

/**
 * The song of each artist attached to its most popular (highest `members`)
 * non-adult anime, behind the parental {@link safeMusicFilter}.
 */
export const artistEnrichmentSql = (ids: number[]): SQL => sql`
  SELECT DISTINCT ON (${musicArtist.artistId})
    ${musicArtist.artistId} AS "artistId", ${music.title} AS "songTitle",
    ${anime.title} AS "animeTitle"
  FROM ${musicArtist}
  JOIN ${music} ON ${music.id} = ${musicArtist.musicId}
  JOIN ${animeMusic} ON ${animeMusic.musicId} = ${music.id}
  JOIN ${anime} ON ${anime.malId} = ${animeMusic.animeId}
  WHERE ${inArray(musicArtist.artistId, ids)} AND ${music.title} IS NOT NULL
    AND ${safeAnimeSql(sql`${anime}`)} AND ${safeMusicFilter()}
  ORDER BY ${musicArtist.artistId}, ${anime.members} DESC NULLS LAST,
    ${music.id}`
