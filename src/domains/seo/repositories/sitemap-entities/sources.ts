/**
 * Definitions of the entity segments, each with the page's own floor.
 *
 * @module domains/seo/repositories/sitemap-entities/sources
 * @remarks
 * Large families are keyset definitions over an indexed table; small ones
 * (studio, magazine, artist) are `FROM` fragments exposing `e.id` and `e.name`.
 * A row is listed only when the page it links to renders (no 404, no empty
 * page).
 */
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
import type { KeysetDefinition } from './source'

/** Manga: stored adult flag (`manga.is_adult`; partial index `manga_safe_mal_id_idx`). */
export const mangaKeyset: KeysetDefinition = {
  table: sql`manga`,
  id: sql`mal_id`,
  name: sql`title`,
  where: safeMangaSql(alias('manga')),
}

/**
 * Characters: stored `character.is_safe` (not only adult appearances) and no
 * provisional name; both match the partial index `character_safe_mal_id_idx`.
 */
export const characterKeyset: KeysetDefinition = {
  table: sql`character`,
  id: sql`mal_id`,
  name: sql`name`,
  where: sql`is_safe AND name NOT LIKE ${PROVISIONAL_NAME_PATTERN}`,
}

/** Staff and voice actors: every row has a page. */
export const staffKeyset: KeysetDefinition = {
  table: sql`staff`,
  id: sql`mal_id`,
  name: sql`name`,
  where: sql`true`,
}

/** Themes: stored `music.is_safe` flag. */
export const musicKeyset: KeysetDefinition = {
  table: sql`music`,
  id: sql`id`,
  name: sql`title`,
  where: sql`is_safe`,
}

/** Artists with at least one visible (safe) theme. */
export const artistFrom = sql`FROM (
  SELECT ar.id, ar.name FROM artist ar
  WHERE EXISTS (
    SELECT 1 FROM music_artist ma JOIN music mu ON mu.id = ma.music_id
    WHERE ma.artist_id = ar.id AND mu.is_safe)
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
