/**
 * Page the browser should show for the item the queue just moved to.
 *
 * @module domains/player/utils/follow-item/util
 */
import type { MediaItem } from '@player/types'
import { getItemRoute } from '@player/utils/item-route'

/**
 * Route to navigate to, or `undefined` to stay where we are.
 *
 * @param item - Item that became current
 * @param pathname - Path of the page being shown
 * @param dock - Item of that page's dock, when the caller checks the page: a
 * player page (any dock) follows the new item to its own player page, across
 * kinds and works (episode → song → chapter), so the layer goes from one
 * docked player to the next without detouring through the mini-player; a page
 * without a dock (`null`) never follows. Items without a page (trailers)
 * never navigate.
 */
export const getFollowHref = (
  item: MediaItem | undefined,
  pathname: string,
  dock?: MediaItem | null
): string | undefined => {
  if (!item || dock === null) return
  // The page already shows this item (e.g. a showcase playground hosting the
  // dock off the item's own route): there is nothing to follow.
  if (dock?.resourceId === item.resourceId) return
  const href = getItemRoute(item)
  return href && href !== pathname ? href : undefined
}
