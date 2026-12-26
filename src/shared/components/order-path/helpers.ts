/**
 * Pure helpers of the order path.
 *
 * @module shared/components/order-path/helpers
 */
import type { OrderPathEntry } from './types'

/**
 * "You're on 7 of 9, in publication order", or the size of the path when no
 * title is the current one.
 */
export const getOrderPathNote = (
  entries: readonly OrderPathEntry[],
  orderName = 'order'
): string => {
  const current = entries.find(({ isCurrent }) => isCurrent)?.position
  return current
    ? `You're on ${current} of ${entries.length}, in ${orderName}`
    : `${entries.length} titles, in ${orderName}`
}
