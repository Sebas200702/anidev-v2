/**
 * Copy of the parent entity card per entity kind.
 *
 * @module domains/player/components/parent-entity-card/constants
 */
import type { EntityCopy, ParentEntityKind } from './types'

/** Kicker, call to action and placeholder plate per kind. */
export const ENTITY_COPY: Record<ParentEntityKind, EntityCopy> = {
  anime: {
    kicker: 'From the anime',
    cta: 'View anime',
    placeholder: 'anime-poster',
    kanji: '作品',
    emblem: 'screen',
  },
  manga: {
    kicker: 'From the manga',
    cta: 'View manga',
    placeholder: 'manga-cover',
    kanji: '作品',
    emblem: 'book',
  },
  artist: {
    kicker: 'From the artist',
    cta: 'View artist',
    placeholder: 'staff-photo',
    kanji: 'アーティスト',
    emblem: 'mic',
  },
}

/** Most thumbnails the card shows beside the text. */
export const MAX_ENTITY_THUMBS = 4
