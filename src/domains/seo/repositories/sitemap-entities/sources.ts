/**
 * Definitions of the entity segments, each with the page's own floor.
 *
 * @module domains/seo/repositories/sitemap-entities/sources
 * @remarks
 * Large families are keyset definitions over an indexed table; small ones
 * (studio, magazine, artist) are `FROM` fragments exposing `e.id` and `e.name`.
 * A row is listed only when the page it links to renders (no 404, no empty
 * page). Manga and characters also need a popularity floor.
 */
import {
  PROVISIONAL_NAME_PATTERN,
  alias,
  safeAnimeSql,
  safeMangaSql,
} from '@people/repositories/shared'
import {
  SITEMAP_CHARACTER_MIN_FAVORITES,
  SITEMAP_MANGA_MIN_MEMBERS,
} from '@seo/constants'
import { MAGAZINE_PAGE_ROLE, STUDIO_PAGE_ROLE } from '@producer/constants'
import {
  animeCompanyTitlesSql,
  magazineTitlesSql,
} from '@search/repositories/search-producers'
import { sql, type SQL } from 'drizzle-orm'
import type { KeysetDefinition } from './source'

/**
 * Manga: stored adult flag (`manga.is_adult`; partial index
 * `manga_safe_mal_id_idx`) and at least {@link SITEMAP_MANGA_MIN_MEMBERS}.
 */
export const mangaKeyset: KeysetDefinition = {
  table: sql`manga`,
  id: sql`mal_id`,
  name: sql`title`,
  where: sql`${safeMangaSql(alias('manga'))}
    AND members >= ${SITEMAP_MANGA_MIN_MEMBERS}`,
}

/**
 * Characters: stored `character.is_safe` (not only adult appearances) and no
 * provisional name (both match the partial index `character_safe_mal_id_idx`),
 * with at least {@link SITEMAP_CHARACTER_MIN_FAVORITES}.
 */
export const characterKeyset: KeysetDefinition = {
  table: sql`character`,
  id: sql`mal_id`,
  name: sql`name`,
  where: sql`is_safe AND name NOT LIKE ${PROVISIONAL_NAME_PATTERN}
    AND favorites >= ${SITEMAP_CHARACTER_MIN_FAVORITES}`,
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
  WHERE ar.merged_into IS NULL AND EXISTS (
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

/** Published articles; the name is the stored slug. */
export const newsFrom = sql`FROM (
  SELECT id, slug AS name FROM news_article
  WHERE status = 'published' AND language = 'en'
) e`
