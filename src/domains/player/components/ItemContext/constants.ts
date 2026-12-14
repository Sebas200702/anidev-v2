/**
 * Artwork frames and copy of the item context block.
 *
 * @module domains/player/components/ItemContext/constants
 */
import type { ArtworkAspect, ArtworkFrame, ContextItemKind } from './types'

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
