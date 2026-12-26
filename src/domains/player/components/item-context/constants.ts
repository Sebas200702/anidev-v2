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
    width: 240,
    height: 135,
    sizeClass: 'aspect-video w-28 sm:w-60',
    placeholder: 'episode-thumbnail',
  },
  square: {
    width: 136,
    height: 136,
    sizeClass: 'aspect-square w-[clamp(6rem,11vw,8.5rem)]',
    placeholder: 'music-cover',
  },
  page: {
    width: 136,
    height: 193,
    sizeClass: 'aspect-[19/27] w-[clamp(6rem,11vw,8.5rem)]',
    placeholder: 'manga-cover',
  },
}

/** Heading of the block per kind: title, Japanese word and pixel emblem. */
export const ITEM_HEADINGS = {
  episode: { title: 'This episode', kanji: '今回', emblem: 'tv' },
  song: { title: 'This song', kanji: '今回', emblem: 'bookmark' },
  chapter: { title: 'This chapter', kanji: '今回', emblem: 'bookmark' },
} as const

/** Grid of the previous / next cards under the item, per aspect. */
export const NAV_LAYOUT_CLASSES: Record<ArtworkAspect, string> = {
  video: 'grid max-w-180 gap-2.5 sm:grid-cols-2',
  square: 'grid gap-3 sm:grid-cols-2',
  page: 'grid grid-cols-2 gap-3',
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

/** Thumbnail size of a navigation card per aspect. */
export const NAV_THUMB_CLASSES: Record<ArtworkAspect, string> = {
  video: 'h-8 w-14',
  square: 'size-12',
  page: 'h-12 w-9',
}
