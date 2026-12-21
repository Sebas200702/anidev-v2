/**
 * Parses queue entries with the schema of the server that enqueued them.
 *
 * @module scripts/scene-index/crowd-payload
 */
import { sceneBatchBodySchema } from '@search/schemas/scene-crowd-schema'
import { z } from 'zod'
import type { CrowdEntry } from './crowd-types'

const envelope = z.object({
  animeId: z.number().int().positive(),
  episode: z.number().int().min(0),
  sourceId: z.string().min(1).max(200),
  startMs: z.number(),
  endMs: z.number(),
  frames: z.unknown(),
  ipHash: z.string().min(1),
  receivedAt: z.number(),
  attempts: z.number().int().min(0).optional(),
})

/**
 * Entry of the queue, or `null` when the JSON or any field is invalid. The
 * frames and the range go through `sceneBatchBodySchema`, the rules the
 * server already enforced, so a corrupt entry is never decoded.
 */
export const parseEntry = (raw: string): CrowdEntry | null => {
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return null
  }
  const head = envelope.safeParse(json)
  if (!head.success) return null
  const { frames, attempts, ...rest } = head.data
  const batch = sceneBatchBodySchema.safeParse({
    token: '-',
    startMs: rest.startMs,
    endMs: rest.endMs,
    frames,
  })
  if (!batch.success) return null
  return { ...rest, frames: batch.data.frames, attempts: attempts ?? 0 }
}
