/**
 * Zod schemas for the episode skip-times endpoint.
 *
 * @module anime/schemas/skip-times-schema
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { INT32_MAX, INT32_MIN } from '@shared/schemas/constants'
import { int32IdSchema } from '@shared/schemas/query-schema'

/** Video durations accepted by the endpoint, in seconds (10 s – 8 h). */
const MIN_DURATION_SECONDS = 10
const MAX_DURATION_SECONDS = 8 * 60 * 60

/**
 * **Request schema** for
 * `GET /api/anime/:malId/episodes/:number/skip-times?duration=<seconds>`.
 */
export const getEpisodeSkipTimesSchema = z.object({
  params: z.object({
    malId: int32IdSchema,
    number: z.coerce.number().int().min(INT32_MIN).max(INT32_MAX),
  }),
  query: z.object({
    duration: z.coerce
      .number()
      .finite()
      .min(MIN_DURATION_SECONDS)
      .max(MAX_DURATION_SECONDS),
  }),
  body: z.unknown().optional(),
})

const skipSegmentSchema = z.object({
  kind: z.enum(['Opening', 'Ending', 'Recap']),
  startSeconds: z.number().min(0),
  endSeconds: z.number().min(0),
})

/** **Response schema** — skip segments in the API envelope. */
export const episodeSkipTimesResponseSchema = createApiResponseSchema(
  z.object({ segments: z.array(skipSegmentSchema) })
)
