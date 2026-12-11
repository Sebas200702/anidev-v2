/**
 * Types of the media placeholder family.
 *
 * @module shared/utils/media-placeholder/types
 */
import type {
  MEDIA_PLACEHOLDER_KINDS,
  MEDIA_PLACEHOLDER_TIERS,
} from './constants'

/** One placeholder file of `public/placeholders` (without tier or extension). */
export type MediaPlaceholderKind = (typeof MEDIA_PLACEHOLDER_KINDS)[number]

/** Tier of a placeholder file: the `card` plate or its `small` twin. */
export type MediaPlaceholderTier = (typeof MEDIA_PLACEHOLDER_TIERS)[number]
