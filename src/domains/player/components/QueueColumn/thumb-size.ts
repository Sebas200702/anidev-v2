/**
 * Size of a queue row thumbnail by item kind.
 *
 * @module domains/player/components/QueueColumn/thumb-size
 */
import type { MediaKind } from '@player/types'

/**
 * Shape of a queue thumbnail on top of `card-thumb` (40x56, a manga cover):
 * video items (episodes, trailers) are 96x54 and songs 48x48.
 *
 * @remarks `kind` defaults to music like `QueueRowData`.
 * @example
 * getQueueThumbSizeClass('episode') // 'card-thumb-wide'
 */
export const getQueueThumbSizeClass = (kind: MediaKind = 'music'): string => {
  if (kind === 'episode' || kind === 'trailer') return 'card-thumb-wide'
  return kind === 'manga' ? '' : 'card-thumb-square'
}

/**
 * Pixel width requested from `/media` for a queue thumbnail: the 96px (video)
 * or 48px (square) box at 2x density, snapped to a `/media` bucket so
 * the row never downloads the full-size artwork.
 *
 * @example
 * getQueueThumbSrcWidth('episode') // 160
 */
export const getQueueThumbSrcWidth = (kind: MediaKind = 'music'): number =>
  kind === 'episode' || kind === 'trailer' ? 160 : 96
