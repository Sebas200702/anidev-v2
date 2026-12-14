/**
 * Width of a queue row thumbnail by item kind.
 *
 * @module domains/player/components/QueueColumn/thumb-size
 */
import type { MediaKind } from '@player/types'

/**
 * Tailwind width class of a 54px-tall queue thumbnail: video items (episodes,
 * trailers) are 16:9, songs and manga square.
 *
 * @remarks Shared by the React row and the server-painted prerender so the
 * hydrated queue does not jump. `kind` defaults to music like `QueueRowData`.
 * @example
 * getQueueThumbWidthClass('episode') // 'w-24'
 */
export const getQueueThumbWidthClass = (kind: MediaKind = 'music'): string =>
  kind === 'episode' || kind === 'trailer' ? 'w-24' : 'w-[54px]'
