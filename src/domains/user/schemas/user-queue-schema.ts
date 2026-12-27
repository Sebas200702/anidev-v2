/**
 * Request and response shapes of `/api/user/queue`.
 *
 * @module domains/user/schemas/user-queue-schema
 * @remarks
 * The body is the queue snapshot the player keeps in the browser. Its shape
 * is checked and its size capped here, so a client cannot fill the table.
 */
import { toStoredArtwork } from '@utils/media-revision'
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'

export const MAX_QUEUE_ITEMS = 500
export const MAX_QUEUE_BYTES = 256_000

const uid = z.string().min(1).max(100)
const uids = z.array(uid).max(MAX_QUEUE_ITEMS)

export const queueSnapshotSchema = z
  .object({
    version: z.number().int().min(1).max(1000),
    position: z.number().min(0).max(1_000_000),
    origins: z.literal(true).optional(),
    queue: z
      .object({
        items: z
          .record(uid, z.record(z.string(), z.unknown()))
          .refine((items) => Object.keys(items).length <= MAX_QUEUE_ITEMS, {
            message: `At most ${MAX_QUEUE_ITEMS} items`,
          }),
        order: uids,
        playOrder: uids,
        history: uids,
        cursor: z.number().int().min(-1).max(MAX_QUEUE_ITEMS),
        repeat: z.enum(['off', 'all', 'one']),
        shuffle: z.object({ enabled: z.boolean(), seed: z.number() }),
      })
      .passthrough(),
  })
  .overwrite((snapshot) => ({
    ...snapshot,
    queue: {
      ...snapshot.queue,
      items: toStoredArtwork(snapshot.queue.items),
    },
  }))
  .refine((snapshot) => JSON.stringify(snapshot).length <= MAX_QUEUE_BYTES, {
    message: `The queue is larger than ${MAX_QUEUE_BYTES} bytes`,
  })

const noInput = z.object({}).optional().default({})

export const getUserQueueRequestSchema = z.object({
  params: noInput,
  query: noInput,
  body: z.unknown().optional(),
})

export const putUserQueueRequestSchema = z.object({
  params: noInput,
  query: noInput,
  body: z.object({ snapshot: queueSnapshotSchema }).strict(),
})

export const userQueueResponseSchema = createApiResponseSchema(
  z.object({
    snapshot: z.unknown().nullable(),
    updatedAt: z.string().nullable(),
  })
)

export const userQueueSavedResponseSchema = createApiResponseSchema(
  z.object({ updatedAt: z.string() })
)

export type QueueSnapshotBody = z.infer<typeof queueSnapshotSchema>
