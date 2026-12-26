/**
 * Width of a queue row thumbnail by item kind.
 *
 * @module domains/player/components/QueueColumn/thumb-size
 */
import type { MediaKind } from '@player/types'

/**
 * Tailwind width class of a 45px-tall queue thumbnail: video items (episodes,
 * trailers) are 16:9, songs and manga square.
 *
 * @remarks Used by the queue row (live and server-rendered) so the
 * hydrated queue does not jump. `kind` defaults to music like `QueueRowData`.
 * @example
 * getQueueThumbWidthClass('episode') // 'w-20'
 */
export const getQueueThumbWidthClass = (kind: MediaKind = 'music'): string =>
  kind === 'episode' || kind === 'trailer' ? 'w-20' : 'w-11.25'

/**
 * Pixel width requested from `/media` for a queue thumbnail: the 80px (video)
 * or 45px (square) box at 2x density, snapped to a `/media` bucket so
 * the row never downloads the full-size artwork.
 *
 * @example
 * getQueueThumbSrcWidth('episode') // 160
 */
export const getQueueThumbSrcWidth = (kind: MediaKind = 'music'): number =>
  kind === 'episode' || kind === 'trailer' ? 160 : 96
