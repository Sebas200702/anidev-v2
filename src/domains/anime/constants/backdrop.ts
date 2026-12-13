/**
 * Constants of the anime backdrop pick used as the banner of entity pages.
 *
 * @module domains/anime/constants/backdrop
 */

/**
 * Media types that can serve as a backdrop, in order of preference: the 16:9
 * background first, the wide banner when an anime has no background.
 */
export const ANIME_BACKDROP_MEDIA_TYPES = ['background', 'banner'] as const

/** Most candidate anime ids an entity hands to the backdrop pick. */
export const ANIME_BACKDROP_CANDIDATE_LIMIT = 20
