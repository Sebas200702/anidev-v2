/**
 * Queue editing and navigation commands of a room.
 *
 * @module domains/party/schemas/queue-command-schema
 * @remarks
 * The room queue is server-authoritative and minimal: `items` + `order`, with
 * the current item living in the playback state. Shuffle, repeat, history and
 * cursor stay client-local. `next`/`previous` navigate the shared order.
 */
import { z } from 'zod'
import { MAX_ENQUEUE_BATCH, MAX_QUEUE_ITEMS } from '@party/constants'
import { commandEnvelope } from './command-envelope'
import { partyMediaItemSchema } from './media-item-schema'

const uidPayload = z.object({ uid: z.string().min(1).max(64) }).strict()

export const queueCommandSchemas = [
  z
    .object({
      ...commandEnvelope,
      type: z.literal('enqueue'),
      payload: z
        .object({
          items: z.array(partyMediaItemSchema).min(1).max(MAX_ENQUEUE_BATCH),
          /**
           * `next` inserts right after the current item, `now` also puts the
           * first one on; default `end`.
           */
          position: z.enum(['end', 'next', 'now']).optional(),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      ...commandEnvelope,
      type: z.literal('remove'),
      payload: uidPayload,
    })
    .strict(),
  z
    .object({
      ...commandEnvelope,
      type: z.literal('move'),
      payload: z
        .object({
          uid: z.string().min(1).max(64),
          toIndex: z.number().int().min(0).max(MAX_QUEUE_ITEMS),
        })
        .strict(),
    })
    .strict(),
  z.object({ ...commandEnvelope, type: z.literal('clear') }).strict(),
  z
    .object({
      ...commandEnvelope,
      type: z.literal('next'),
      payload: z
        .object({
          /** The item that just finished: "it ended", not "skip it". */
          endedUid: z.string().min(1).max(64),
        })
        .strict()
        .optional(),
    })
    .strict(),
  z.object({ ...commandEnvelope, type: z.literal('previous') }).strict(),
] as const
