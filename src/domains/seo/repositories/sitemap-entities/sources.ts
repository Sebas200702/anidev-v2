/**
 * `FROM` fragments of the entity segments, each with the page's own floor.
 *
 * @module domains/seo/repositories/sitemap-entities/sources
 * @remarks
 * Every fragment exposes `e.id` and `e.name`. A row is listed only when the
 * page it links to renders (no 404, no empty page).
 */
import { safeCharacterIdSql } from '@people/repositories/shared/safe-character'
import {
  PROVISIONAL_NAME_PATTERN,
  alias,
  safeAnimeSql,
  safeMangaSql,
} from '@people/repositories/shared/sql'
import { MAGAZINE_PAGE_ROLE, STUDIO_PAGE_ROLE } from '@producer/constants'
import {
  animeCompanyTitlesSql,
  magazineTitlesSql,
} from '@search/repositories/search-producers/titles'
import { sql, type SQL } from 'drizzle-orm'

/** Manga: stored adult flag (`manga.is_adult`). */
export const mangaFrom = sql`FROM (
  SELECT mal_id AS id, title AS name FROM manga WHERE ${safeMangaSql(alias('manga'))}
) e`

/** Characters: no provisional name, not only adult appearances. */
export const characterFrom = sql`FROM (
  SELECT mal_id AS id, name FROM character
  WHERE name NOT LIKE ${PROVISIONAL_NAME_PATTERN}
    AND ${safeCharacterIdSql(sql`character.mal_id`)}
) e`

/** Staff and voice actors: every row has a page. */
export const staffFrom = sql`FROM (SELECT mal_id AS id, name FROM staff) e`

/** Artists with at least one visible (safe) theme. */
export const artistFrom = sql`FROM (
  SELECT ar.id, ar.name FROM artist ar
  WHERE EXISTS (
    SELECT 1 FROM music_artist ma JOIN music mu ON mu.id = ma.music_id
    WHERE ma.artist_id = ar.id AND mu.is_safe)
) e`

/** Themes: stored `music.is_safe` flag. */
export const musicFrom = sql`FROM (
  SELECT id, title AS name FROM music WHERE is_safe
) e`

/** First title of each producer in `titles`, `Default` type first. */
const firstTitleSql = (titles: SQL): SQL => sql`(
  SELECT DISTINCT ON (t.producer_id) t.producer_id AS id, t.title AS name
  FROM (${titles}) t
  ORDER BY t.producer_id, (t.type <> 'Default'), t.id
)`

/** Producers with at least one safe credit of `role` on `media`. */
const creditedSql = (
  link: 'anime_producer' | 'manga_producer',
  media: 'anime' | 'manga',
  role: string,
  safe: SQL
): SQL => sql`(
  SELECT DISTINCT c.producer_id FROM ${sql.raw(link)} c
  JOIN ${sql.raw(media)} w ON w.mal_id = c.${sql.raw(`${media}_id`)}
  WHERE c.role = ${role} AND ${safe}
)`

/** Studios: company-named producers with a visible `studio` anime credit. */
export const studioFrom = (): SQL => {
  const scope = creditedSql(
    'anime_producer',
    'anime',
    STUDIO_PAGE_ROLE,
    safeAnimeSql(alias('w'))
  )
  return sql`FROM ${firstTitleSql(animeCompanyTitlesSql(scope))} e`
}

/** Magazines: producers with a visible serialized manga. */
export const magazineFrom = (): SQL => {
  const scope = creditedSql(
    'manga_producer',
    'manga',
    MAGAZINE_PAGE_ROLE,
    safeMangaSql(alias('w'))
  )
  return sql`FROM ${firstTitleSql(magazineTitlesSql(scope))} e`
}
