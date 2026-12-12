/**
 * Route of the page that owns a queued item.
 *
 * @module domains/player/utils/item-route/util
 */
import type { MediaItem } from '@player/types'

/**
 * Page the mini-player's expand button opens.
 *
 * @returns `undefined` for items without their own page (tracks, trailers)
 */
export const getItemRoute = (item: MediaItem): string | undefined => {
  if (item.kind === 'episode')
    return `/anime/${item.payload.malId}/episode/${item.payload.number}`
  if (item.kind === 'manga')
    return `/manga/${item.payload.mangaId}/chapter/${item.payload.chapterId}`
  return undefined
}
