/**
 * Home-carousel constants of the anime domain.
 *
 * @module domains/anime/constants/carousel
 */

/**
 * Media assets a home-carousel slide cannot render without.
 *
 * @remarks
 * The slide is built from a banner plus the title's clear logo, so an anime
 * missing either one is not eligible.
 *
 * @see {@link animeCarouselRepository.getTopPopularWithMedia}
 */
export const CAROUSEL_REQUIRED_MEDIA_TYPES = ['banner', 'clearlogo'] as const

/** How many slides the home carousel shows. */
export const CAROUSEL_SLIDE_LIMIT = 6

/**
 * Media source preference when an anime has the same asset from several
 * providers (first match wins).
 */
export const CAROUSEL_SOURCE_PRIORITY = ['anilist', 'kitsu', 'thetvdb'] as const

/** Asset sizes a carousel slide accepts; anything else falls back to `default`. */
export const CAROUSEL_MEDIA_SIZES = ['default', 'small', 'large'] as const
