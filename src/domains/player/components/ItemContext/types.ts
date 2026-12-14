/**
 * Types of the item context block.
 *
 * @module domains/player/components/ItemContext/types
 */
import type { MediaPlaceholderKind } from '@utils/media-placeholder'

/** What the page is about: decides the empty-description copy. */
export type ContextItemKind = 'episode' | 'song' | 'chapter'

/** Shape of the artwork: episode thumbnail, song cover or first manga page. */
export type ArtworkAspect = 'video' | 'square' | 'page'

/** Box of the artwork at its rendered size, plus its placeholder plate. */
export interface ArtworkFrame {
  width: number
  height: number
  sizeClass: string
  placeholder: MediaPlaceholderKind
}

/** Description ready to render, flagged when it is the fallback copy. */
export interface ItemDescription {
  text: string
  isEmpty: boolean
}

/** Which neighbour a navigation card points to. */
export type NavSide = 'previous' | 'next'

/** One neighbour item (previous / next episode, song or chapter). */
export interface ItemNavCard {
  /** Short mono label, e.g. `E06` or `E08 · Next`. */
  label: string
  title: string
  href: string
  imageUrl?: string
}

/** Neighbours of the item; a missing side shows a disabled card. */
export interface ItemNav {
  previous?: ItemNavCard
  next?: ItemNavCard
}
