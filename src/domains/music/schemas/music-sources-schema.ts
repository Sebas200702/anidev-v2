/**
 * @module @music/schemas/music-sources-schema
 * @remarks Response schema of `GET /api/music/:id/sources`.
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'

/** One playable source of a music track. */
export const musicSourceSchema = z.object({
  provider: z.string(),
  audioUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  resolution: z.string().optional(),
  versionId: z.number().optional(),
  version: z.number().optional(),
  durationMs: z.number().optional(),
})

/** Success envelope of the sources route. */
export const musicSourcesResponseSchema = createApiResponseSchema(
  z.object({ sources: z.array(musicSourceSchema) })
)
