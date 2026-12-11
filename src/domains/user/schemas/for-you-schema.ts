/**
 * Zod schemas of the `/api/user/playlists/for-you` routes.
 *
 * @module domains/user/schemas/for-you-schema
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { musicCardSchema } from '@music/schemas'
import { playlistApiSchema, playlistName } from './playlist-schema'

const emptyObject = z.object({}).optional().default({})
const mixKey = z.string().trim().min(1).max(64)

export const forYouRequestSchema = z.object({
  params: emptyObject,
  query: emptyObject,
  body: z.unknown().optional(),
})

export const forYouMixRequestSchema = z.object({
  params: z.object({ mixKey }),
  query: emptyObject,
  body: z.unknown().optional(),
})

export const forYouSaveRequestSchema = z.object({
  params: z.object({ mixKey }),
  query: emptyObject,
  body: z.object({ name: playlistName.optional() }).strict().nullish(),
})

const mixSummary = {
  key: z.string(),
  kind: z.enum([
    'taste',
    'on-repeat',
    'discovery',
    'rediscover',
    'anime',
    'popular',
  ]),
  seed: z
    .object({
      type: z.enum(['artist', 'genre', 'anime']),
      id: z.number(),
      name: z.string(),
    })
    .optional(),
  trackCount: z.number(),
}

export const forYouResponseSchema = createApiResponseSchema(
  z.object({
    mixes: z.array(
      z.object({ ...mixSummary, previewTracks: z.array(musicCardSchema) })
    ),
  })
)

export const forYouMixResponseSchema = createApiResponseSchema(
  z.object({ mix: z.object(mixSummary), tracks: z.array(musicCardSchema) })
)

export const forYouSaveResponseSchema =
  createApiResponseSchema(playlistApiSchema)
