/**
 * Constants for the manga page-image cache.
 *
 * @module domains/manga/cache/manga-image-cache/constants
 */

/**
 * Seconds a cached page image lives. Short on purpose: a chapter is ~10 MB,
 * so the cache only needs to cover one reading session and the retries that
 * follow a provider hiccup, not become a mirror of the providers.
 */
export const MANGA_IMAGE_CACHE_TTL_SECONDS = 1800

/** Largest image worth caching; anything bigger is streamed through once. */
export const MANGA_IMAGE_CACHE_MAX_BYTES = 4 * 1024 * 1024

/** Key prefix of cached images. */
export const MANGA_IMAGE_CACHE_PREFIX = 'manga-img:'
