/**
 * Domain constants for SEO (sitemaps and crawler directives).
 *
 * @module domains/seo/constants
 */
import { CACHE_VERSIONS } from '@lib/cache/versions'

/** Maximum URLs per sitemap page (the protocol allows 50,000). */
export const SITEMAP_PAGE_SIZE = 10_000

/** Cache key prefix of the sitemap documents, layouts and row lists. */
export const SITEMAP_CACHE_PREFIX = `seo:sitemap:v${CACHE_VERSIONS.sitemap}`

/*
 * Floors of the sitemap: only pages worth indexing are submitted.
 * Pages below them stay public, crawlable and indexable.
 */

/** Minimum `anime.members` for an anime page to be submitted. */
export const SITEMAP_ANIME_MIN_MEMBERS = 1000

/** Minimum `manga.members` for a manga page to be submitted. */
export const SITEMAP_MANGA_MIN_MEMBERS = 1000

/** Minimum `character.favorites` for a character page to be submitted. */
export const SITEMAP_CHARACTER_MIN_FAVORITES = 50

/**
 * Minimum popularity (members of the most popular linked anime) for a song
 * page to be submitted, and for an artist's most popular safe song.
 */
export const SITEMAP_MUSIC_MIN_POPULARITY = 50_000

/** Minimum distinct safe songs for an artist page to be submitted. */
export const SITEMAP_ARTIST_MIN_SONGS = 2

/** Minimum distinct safe anime credited for a studio page to be submitted. */
export const SITEMAP_STUDIO_MIN_ANIME = 3

/** Minimum distinct safe manga credited for a magazine page to be submitted. */
export const SITEMAP_MAGAZINE_MIN_SERIES = 5

/** Paths crawlers must skip (`Disallow:` lines of `robots.txt`). */
export const ROBOTS_DISALLOWED_PATHS = [
  '/api/',
  '/showcase',
  '/design-system',
] as const

/** `Cache-Control` of the sitemap and robots responses. */
export const SEO_CACHE_CONTROL = 'public, max-age=3600'
