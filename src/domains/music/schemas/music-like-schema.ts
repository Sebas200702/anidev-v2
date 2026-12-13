/**
 * @module @music/schemas/music-like-schema
 * @remarks Zod schema of the song like answer, shared by the PUT and DELETE routes.
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'

/** Answer of `PUT|DELETE /api/music/:id/like`: the state after the change. */
export const musicLikeResponseSchema = createApiResponseSchema(
  z.object({
    musicId: z.number(),
    liked: z.boolean(),
    likeCount: z.number(),
  })
)
