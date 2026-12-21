/**
 * Types of the parent entity card.
 *
 * @module domains/player/components/parent-entity-card/types
 */
import type { MediaPlaceholderKind } from '@utils/media-placeholder'

/** What the item belongs to. */
export type ParentEntityKind = 'anime' | 'manga' | 'artist'

/** Fixed copy and placeholder plate of one entity kind. */
export interface EntityCopy {
  kicker: string
  cta: string
  placeholder: MediaPlaceholderKind
}

/** A small linked artwork (another song of the artist, …). */
export interface EntityThumb {
  title: string
  href: string
  imageUrl?: string
}
