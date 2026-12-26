/**
 * Types of the parent entity card.
 *
 * @module domains/player/components/parent-entity-card/types
 */
import type { PixelEmblemName } from '@components/pixel-emblem'
import type { MetaItem } from '@player/components/meta-list'
import type { MediaPlaceholderKind } from '@utils/media-placeholder'

/** What the item belongs to. */
export type ParentEntityKind = 'anime' | 'manga' | 'artist'

/** Fixed copy and placeholder plate of one entity kind. */
export interface EntityCopy {
  kicker: string
  cta: string
  placeholder: MediaPlaceholderKind
  /** Japanese word of the section header. */
  kanji: string
  emblem: PixelEmblemName
}

/** A small linked artwork (another song of the artist, …). */
export interface EntityThumb {
  title: string
  href: string
  imageUrl?: string
}

/** What a card draws about the entity. */
export interface EntityContent {
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  href: string
  altTitle?: string
  imageUrl?: string
  meta?: readonly MetaItem[]
  genres: readonly string[]
  synopsis?: string | null
  thumbs?: readonly EntityThumb[]
}
