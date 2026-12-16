/**
 * Domain constants for producers (studios, producers, licensors, magazines).
 *
 * @module domains/producer/constants
 */

/**
 * Credit roles across media: anime (`anime_producer.role`) plus manga
 * (`manga_producer.role`: `publisher`, `imprint`, `serialization` magazines).
 */
export const PRODUCER_ROLES = [
  'studio',
  'producer',
  'licensor',
  'serialization',
  'publisher',
  'imprint',
] as const

/** Whitelisted sort fields for the producer list. */
export const producerSortFields = ['works', 'name'] as const

/** `producer_title.type` of the canonical name. */
export const DEFAULT_PRODUCER_TITLE_TYPE = 'Default'

/** Anime per page of the studio's Anime tab and series per page of a magazine's. */
export const PRODUCER_WORKS_PAGE_SIZE = 24

/** Works shown by the Most popular section of the overview. */
export const PRODUCER_POPULAR_LIMIT = 10

/** Genres drawn in the aside bar list. */
export const PRODUCER_TOP_GENRES_LIMIT = 6

/** `anime_producer.role` of an animation studio page. */
export const STUDIO_PAGE_ROLE = 'studio'

/** `manga_producer.role` of a magazine page. */
export const MAGAZINE_PAGE_ROLE = 'serialization'

/** Publication states of the magazine status bar, in display order. */
export const MAGAZINE_STATUS_ORDER = [
  { key: 'finished', label: 'Finished' },
  { key: 'publishing', label: 'Publishing' },
  { key: 'on-hiatus', label: 'On hiatus' },
  { key: 'discontinued', label: 'Discontinued' },
] as const

/** `producer_media.media_type` of the logo the `/media/studio/:id/logo` route serves. */
export const PRODUCER_LOGO_MEDIA_TYPE = 'logo'
