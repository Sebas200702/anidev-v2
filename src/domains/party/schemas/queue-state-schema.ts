/**
 * Shape of the queue as stored in Dragonfly.
 *
 * @module domains/party/schemas/queue-state-schema
 * @remarks
 * Validated when read back, including its internal consistency: every uid in
 * `order` exists in `items`, is listed once, and nothing is orphaned.
 */
import { z } from 'zod'
import { MAX_QUEUE_ITEMS } from '@party/constants'
import { partyMediaItemSchema } from './media-item-schema'

export const queueStateSchema = z
  .object({
    items: z.record(z.string(), partyMediaItemSchema),
    order: z.array(z.string()).max(MAX_QUEUE_ITEMS),
  })
  .strict()
  .refine(
    ({ items, order }) =>
      new Set(order).size === order.length &&
      order.length === Object.keys(items).length &&
      order.every((uid) => items[uid]?.uid === uid),
    { message: 'Queue order and items are inconsistent' }
  )
