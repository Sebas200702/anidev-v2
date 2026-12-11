/**
 * @module @music/schemas/music-preview-schema
 * @remarks Response schema of `GET /api/music/:id/preview`.
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'

/** One 30 s preview of a music track. */
export const musicPreviewSchema = z.object({
  provider: z.string(),
  previewUrl: z.string(),
  trackName: z.string(),
  artistName: z.string(),
  artworkUrl: z.string().optional(),
  durationMs: z.number().optional(),
  matchScore: z.number(),
})

/** Success envelope of the preview route. */
export const musicPreviewResponseSchema = createApiResponseSchema(
  z.object({ previews: z.array(musicPreviewSchema) })
)
