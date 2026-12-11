/**
 * Picks the placeholder of an entity and media type.
 *
 * @module shared/utils/media-placeholder/util
 */
import {
  MEDIA_PLACEHOLDER_BY_ENTITY,
  MEDIA_PLACEHOLDER_DIR,
  MEDIA_PLACEHOLDER_SMALL_SLOT,
  MEDIA_PLACEHOLDER_SMALL_WIDTH,
  MEDIA_PLACEHOLDER_TIER_SUFFIX,
} from './constants'
import type { MediaPlaceholderKind, MediaPlaceholderTier } from './types'

/**
 * Placeholder kind of an entity and media type.
 *
 * @param entity - `/media` entity segment (`anime`, `character`, …)
 * @param mediaType - `/media` type segment (`poster`, `banner`, …)
 * @returns The kind, or `undefined` for an unknown entity
 * @example
 * ```typescript
 * getMediaPlaceholderKind('anime', 'banner') // 'anime-banner'
 * ```
 */
export const getMediaPlaceholderKind = (
  entity: string,
  mediaType: string
): MediaPlaceholderKind | undefined => {
  const entry = MEDIA_PLACEHOLDER_BY_ENTITY[entity]
  return entry && (entry.byType?.[mediaType] ?? entry.fallback)
}

/**
 * Tier that fits a rendered slot.
 *
 * @param slot - Short side of the slot in px; unknown keeps the card tier
 * @returns `small` under 80px, else `card`
 * @example
 * ```typescript
 * getMediaPlaceholderSlotTier(48) // 'small'
 * ```
 */
export const getMediaPlaceholderSlotTier = (
  slot?: number
): MediaPlaceholderTier =>
  slot != null && slot < MEDIA_PLACEHOLDER_SMALL_SLOT ? 'small' : 'card'

/**
 * Public URL of a placeholder file in a tier.
 *
 * @param kind - Placeholder kind
 * @param tier - `card` plate or `small` twin (slots under 80px)
 * @returns `/placeholders/{kind}.svg` or `/placeholders/{kind}-small.svg`
 */
export const toMediaPlaceholderTierUrl = (
  kind: MediaPlaceholderKind,
  tier: MediaPlaceholderTier
): string =>
  `${MEDIA_PLACEHOLDER_DIR}/${kind}${MEDIA_PLACEHOLDER_TIER_SUFFIX[tier]}.svg`

/**
 * Public URL of a placeholder file for a requested width.
 *
 * @param kind - Placeholder kind
 * @param width - Requested width in px; under 160 serves the small tier
 * @returns The file of the matching tier
 */
export const toMediaPlaceholderUrl = (
  kind: MediaPlaceholderKind,
  width?: number
): string =>
  toMediaPlaceholderTierUrl(
    kind,
    width != null && width > 0 && width < MEDIA_PLACEHOLDER_SMALL_WIDTH
      ? 'small'
      : 'card'
  )

/**
 * Placeholder URL of a `/media` image URL.
 *
 * @param imageUrl - Any image URL
 * @param tier - `card` plate (default) or `small` twin (slots under 80px)
 * @returns The placeholder of its entity and type, or `undefined` for URLs
 * outside `/media`
 * @example
 * ```typescript
 * getMediaPlaceholderUrl('/media/character/9/image') // '/placeholders/character-portrait.svg'
 * ```
 */
export const getMediaPlaceholderUrl = (
  imageUrl: string,
  tier: MediaPlaceholderTier = 'card'
): string | undefined => {
  const [, root, entity, , mediaType = ''] = imageUrl.split('?')[0].split('/')
  if (root !== 'media' || !entity) return undefined
  const kind = getMediaPlaceholderKind(entity, mediaType)
  return kind && toMediaPlaceholderTierUrl(kind, tier)
}

/** `/placeholders/{name}.svg`: no other folder, no `..`. */
const PLACEHOLDER_PATH = /^\/placeholders\/[a-z-]+\.svg$/

/**
 * Tells whether a URL is one of the local placeholder files.
 *
 * @remarks Strict on purpose: the server reads matches from disk.
 * @param url - Any URL or path
 */
export const isMediaPlaceholderUrl = (url: string): boolean =>
  PLACEHOLDER_PATH.test(url)
