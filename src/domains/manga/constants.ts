/**
 * Domain constants for the printed-media (manga) domain.
 *
 * @module domains/manga/constants
 */
import { INT32_MAX } from '@shared/schemas/constants'

/**
 * Genre names considered adult content for parental-control purposes.
 *
 * @remarks
 * Mirrors {@link module:domains/anime/constants.ADULT_RATINGS} for the anime
 * domain, but manga has no `rating` column, so the floor is expressed as a
 * genre exclusion. Fail-closed: an unset parental variant is treated as `safe`.
 */
export const ADULT_MANGA_GENRES = ['Hentai', 'Erotica'] as const

/** `manga_producer.role` of a serialization magazine (the `magazine` filter). */
export const MANGA_MAGAZINE_ROLE = 'serialization'

/** Comma-separated list of positive magazine MAL ids (`magazine=83,1234`). */
export const MAGAZINE_IDS_PATTERN = /^[1-9]\d{0,9}(,[1-9]\d{0,9})*$/

/** True when every id in a comma list (`83,1234`) fits the int32 column. */
export const isMagazineIdsInRange = (value: string): boolean =>
  value.split(',').every((id) => Number(id) <= INT32_MAX)

/** Synopsis the mapper uses when the catalog has none; pages hide it. */
export const MANGA_NO_SYNOPSIS = 'No synopsis available.'

/** Longest free-text filter value (`query`, `genre`, `theme`…). */
export const MANGA_FILTER_TEXT_MAX_LENGTH = 100
