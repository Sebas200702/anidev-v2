/**
 * Constants of the home trending dossier queries.
 *
 * @module domains/search/repositories/home-trending/constants
 */

/** `anime.status` of a show on air: the anime pick prefers one. */
export const HOME_TRENDING_AIRING_STATUS = 'Currently Airing'

/** `manga.status` of a running series: the manga pick prefers one. */
export const HOME_TRENDING_PUBLISHING_STATUS = 'currently_publishing'

/** `anime_media.media_type` the anime pick requires (wide backdrop art). */
export const HOME_TRENDING_BANNER_MEDIA_TYPE = 'banner'

/** `music.type` of an opening: the music pick is the anime's first one. */
export const HOME_TRENDING_OPENING_TYPE = 'OP'

/** Dub languages the character pick reads its voices in. */
export const HOME_TRENDING_VOICE_LANGUAGES = ['Japanese', 'English'] as const

/** Best-known works (or series, or top songs) listed per pick. */
export const HOME_TRENDING_WORKS_LIMIT = 3

/** Authors named on the manga pick. */
export const HOME_TRENDING_AUTHORS_LIMIT = 2

/** Popularity window that ranks studios, magazines and staff. */
export const HOME_TRENDING_COMPANY_TOP = 300

/** Popularity window that ranks artists (theme songs are sparser). */
export const HOME_TRENDING_ARTIST_TOP = 500

/** Creative roles that count as a staff credit for the staff pick. */
export const HOME_TRENDING_STAFF_KEY_ROLES = [
  'Director',
  'Series Composition',
  'Character Design',
  'Music',
] as const

/** `logo` rows of `producer_media` the studio logo route can serve. */
export const HOME_TRENDING_LOGO_MEDIA_TYPE = 'logo'
