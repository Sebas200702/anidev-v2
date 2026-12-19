/**
 * Artwork frames and copy of the item context block.
 *
 * @module domains/player/components/item-context/constants
 */
import type {
  ArtworkAspect,
  ArtworkFrame,
  ContextItemKind,
  NavSide,
} from './types'

/** Rendered artwork box per aspect: 16:9 thumbnail, square cover, portrait page. */
export const ARTWORK_FRAMES: Record<ArtworkAspect, ArtworkFrame> = {
  video: {
    width: 192,
    height: 108,
    sizeClass: 'aspect-video w-28 sm:w-48',
    placeholder: 'episode-thumbnail',
  },
  square: {
    width: 108,
    height: 108,
    sizeClass: 'aspect-square w-20 sm:w-27',
    placeholder: 'music-cover',
  },
  page: {
    width: 76,
    height: 108,
    sizeClass: 'aspect-[19/27] w-14 sm:w-19',
    placeholder: 'manga-cover',
  },
}

/** Noun used by the empty-description copy. */
export const ITEM_NOUNS: Record<ContextItemKind, string> = {
  episode: 'episode',
  song: 'song',
  chapter: 'chapter',
}

/** Copy of the disabled card when an item has no neighbour on that side. */
export const NAV_FALLBACKS: Record<ContextItemKind, Record<NavSide, string>> = {
  episode: {
    previous: 'This is the first episode',
    next: 'This is the last episode',
  },
  song: {
    previous: 'This is the first song in the queue',
    next: 'This is the last song in the queue',
  },
  chapter: {
    previous: 'This is the first chapter',
    next: 'This is the last chapter',
  },
}

/** Thumbnail size of a navigation card per aspect (32px tall). */
export const NAV_THUMB_CLASSES: Record<ArtworkAspect, string> = {
  video: 'h-8 w-14',
  square: 'size-8',
  page: 'h-8 w-6',
}
