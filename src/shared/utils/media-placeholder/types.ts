/**
 * Types of the media placeholder family.
 *
 * @module shared/utils/media-placeholder/types
 */
import type { MEDIA_PLACEHOLDER_KINDS } from './constants'

/** One placeholder file of `public/placeholders` (without tier or extension). */
export type MediaPlaceholderKind = (typeof MEDIA_PLACEHOLDER_KINDS)[number]
