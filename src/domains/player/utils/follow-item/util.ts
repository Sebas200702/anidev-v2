/**
 * Page the browser should show for the item the queue just moved to.
 *
 * @module domains/player/utils/follow-item/util
 */
import type { MediaItem } from '@player/types'
import { getItemRoute } from '@player/utils/item-route'

const isSameWork = (item: MediaItem, dock: MediaItem): boolean => {
  if (item.kind === 'episode' && dock.kind === 'episode')
    return item.payload.malId === dock.payload.malId
  if (item.kind === 'manga' && dock.kind === 'manga')
    return item.payload.mangaId === dock.payload.mangaId
  return false
}

/**
 * Route to navigate to, or `undefined` to stay where we are.
 *
 * @param item - Item that became current
 * @param pathname - Path of the page being shown
 * @param dock - Item of that page's dock; when given, only an item of the
 * same anime or manga is followed (a store-level advance, e.g. a media key)
 */
export const getFollowHref = (
  item: MediaItem | undefined,
  pathname: string,
  dock?: MediaItem | null
): string | undefined => {
  if (!item || (item.kind !== 'episode' && item.kind !== 'manga')) return
  if (dock !== undefined && (!dock || !isSameWork(item, dock))) return
  const href = getItemRoute(item)
  return href && href !== pathname ? href : undefined
}
