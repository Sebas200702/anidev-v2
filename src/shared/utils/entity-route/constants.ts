/**
 * Constants of the entity-page routes.
 *
 * @module shared/utils/entity-route/constants
 */

/** Tab served by the bare entity URL (`/manga/2/berserk`). */
export const ENTITY_OVERVIEW_TAB = 'overview'

/** Canonical positive int32: no sign, whitespace, decimals or leading zero. */
export const ENTITY_ID_PATTERN = /^[1-9]\d{0,9}$/

/** Largest id the `integer` database column can hold. */
export const ENTITY_ID_MAX = 2_147_483_647

/** Slug used when a name has no letter or digit to build one from. */
export const ENTITY_FALLBACK_SLUG = 'entity'
