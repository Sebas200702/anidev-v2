/**
 * Pure helpers of the order list.
 *
 * @module shared/components/order-list/helpers
 */
import type { OrderListEntry, OrderListRow } from './types'

/** `03`: a position padded to the width of the longest one. */
export const formatOrderPosition = (position: number, total: number) =>
  String(position).padStart(Math.max(2, String(total).length), '0')

/** Numbers the entries and marks the years not to print again. */
export const toOrderListRows = (
  entries: readonly OrderListEntry[]
): OrderListRow[] =>
  entries.map((entry, index) => ({
    ...entry,
    label: formatOrderPosition(index + 1, entries.length),
    isRepeatedYear:
      Boolean(entry.year) && entry.year === entries[index - 1]?.year,
  }))
