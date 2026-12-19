/**
 * Width of a queue row thumbnail by item kind.
 *
 * @module domains/player/components/QueueColumn/thumb-size
 */
import type { MediaKind } from '@player/types'

/**
 * Tailwind width class of a 36px-tall queue thumbnail: video items (episodes,
 * trailers) are 16:9, songs and manga square.
 *
 * @remarks Used by the queue row (live and server-rendered) so the
 * hydrated queue does not jump. `kind` defaults to music like `QueueRowData`.
 * @example
 * getQueueThumbWidthClass('episode') // 'w-16'
 */
export const getQueueThumbWidthClass = (kind: MediaKind = 'music'): string =>
  kind === 'episode' || kind === 'trailer' ? 'w-16' : 'w-9'

/**
 * Pixel width requested from `/media` for a queue thumbnail: the 64px (video)
 * or 36px (square) box at up to 2.5x density, snapped to a `/media` bucket so
 * the row never downloads the full-size artwork.
 *
 * @example
 * getQueueThumbSrcWidth('episode') // 160
 */
export const getQueueThumbSrcWidth = (kind: MediaKind = 'music'): number =>
  kind === 'episode' || kind === 'trailer' ? 160 : 96
