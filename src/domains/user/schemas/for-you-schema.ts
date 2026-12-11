/**
 * Zod schemas of `GET /api/user/playlists/for-you`.
 *
 * @module domains/user/schemas/for-you-schema
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { musicCardSchema } from '@music/schemas'

const emptyObject = z.object({}).optional().default({})

export const forYouRequestSchema = z.object({
  params: emptyObject,
  query: emptyObject,
  body: z.unknown().optional(),
})

export const forYouResponseSchema = createApiResponseSchema(
  z.object({
    source: z.enum(['personalized', 'popular']),
    tracks: z.array(musicCardSchema),
  })
)
