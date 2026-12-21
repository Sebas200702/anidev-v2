/**
 * Request schemas of the crowd scene contribution routes (S29).
 *
 * @module domains/search/schemas/scene-crowd-schema
 */
import { z } from 'zod'
import { batchFramesIssue } from '@search/services/scene-crowd/batch-validation'
import {
  MAX_BATCH_FRAMES,
  MAX_DURATION_MS,
} from '@search/services/scene-crowd/constants'

/** Real stream source ids, e.g. `168760.sun.sub`, `46.monoschinos.sub`. */
export const SOURCE_ID = /^\d{1,10}\.[a-z0-9-]{1,32}\.(sub|dub)$/
const hash64 = z.string().regex(/^[0-9a-f]{16}$/)
const ms = z
  .number()
  .int()
  .min(0)
  .max(MAX_DURATION_MS * 2)

/** `POST /api/scene/contribute/session` body. */
export const sceneSessionBodySchema = z.object({
  animeId: z.number().int().positive().max(2_147_483_647),
  episode: z.number().int().min(0).max(10_000),
  sourceId: z.string().regex(SOURCE_ID),
  durationMs: z.number().int().positive().max(MAX_DURATION_MS),
  device: z.enum(['fine', 'coarse']).optional(),
})

/** `POST /api/scene/contribute/batch` body. */
export const sceneBatchBodySchema = z
  .object({
    token: z.string().min(1).max(1024),
    startMs: ms,
    endMs: ms,
    frames: z
      .array(z.object({ t: ms, p: hash64, d: hash64 }))
      .min(1)
      .max(MAX_BATCH_FRAMES),
  })
  .superRefine((batch, ctx) => {
    const issue = batchFramesIssue(batch)
    if (issue)
      ctx.addIssue({ code: 'custom', message: issue, path: ['frames'] })
  })

export const sceneSessionRequestSchema = z.object({
  params: z.unknown(),
  query: z.unknown(),
  body: sceneSessionBodySchema,
})
export const sceneBatchRequestSchema = z.object({
  params: z.unknown(),
  query: z.unknown(),
  body: sceneBatchBodySchema,
})

export type SceneSessionBody = z.infer<typeof sceneSessionBodySchema>
export type SceneBatchBody = z.infer<typeof sceneBatchBodySchema>
