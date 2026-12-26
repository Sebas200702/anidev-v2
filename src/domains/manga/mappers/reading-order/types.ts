/**
 * Types of the reading order.
 *
 * @module domains/manga/mappers/reading-order/types
 */
import type { OrderPathEntry } from '@components/order-path'

/** One title of the reading order. */
export interface ReadingOrderEntry extends OrderPathEntry {
  malId: number
}
