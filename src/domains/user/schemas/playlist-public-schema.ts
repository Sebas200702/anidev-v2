/**
 * Zod schemas for the public playlist API (`/api/playlists*`).
 *
 * @module domains/user/schemas/playlist-public-schema
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { PLAYLIST_NAME_MAX_LENGTH } from '@user/constants'
import { playlistApiSchema } from './playlist-schema'

/** Highest page the published listing accepts. */
const MAX_PAGE = 1000

const publishedQuery = z.object({
  q: z
    .string()
    .trim()
    .max(PLAYLIST_NAME_MAX_LENGTH)
    .transform((value) => value || undefined)
    .optional(),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
})

export type PublishedPlaylistsQuery = z.infer<typeof publishedQuery>

export const publishedPlaylistsRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: publishedQuery,
  body: z.unknown().optional(),
})

export const publishedPlaylistsResponseSchema = z.object({
  data: z.array(playlistApiSchema),
  status: z.number(),
  meta: z.object({
    count: z.number(),
    page: z.number(),
    pageSize: z.number(),
  }),
})

export const playlistLikeResponseSchema = createApiResponseSchema(
  z.object({
    playlistId: z.number(),
    liked: z.boolean(),
    likeCount: z.number(),
  })
)
