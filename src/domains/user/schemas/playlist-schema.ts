/**
 * Zod schemas for the user playlist API.
 *
 * @module domains/user/schemas/playlist-schema
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { INT32_MAX } from '@shared/schemas/constants'
import { musicCardSchema } from '@music/schemas'
import {
  MAX_TRACKS_PER_PLAYLIST,
  PLAYLIST_DESCRIPTION_MAX_LENGTH,
  PLAYLIST_OWNER_KINDS,
  PLAYLIST_VISIBILITIES,
  PLAYLIST_NAME_MAX_LENGTH,
  PLAYLIST_NAME_MIN_LENGTH,
} from '@user/constants'

const emptyObject = z.object({}).optional().default({})
const idParam = z.coerce.number().int().positive().max(INT32_MAX)
const playlistIdParams = z.object({ playlistId: idParam })
const noBody = z.unknown().optional()

export const playlistName = z
  .string()
  .trim()
  .min(PLAYLIST_NAME_MIN_LENGTH)
  .max(PLAYLIST_NAME_MAX_LENGTH)
const nameBody = z
  .object({
    name: playlistName,
    visibility: z.enum(PLAYLIST_VISIBILITIES).optional(),
  })
  .strict()

export const listPlaylistsRequestSchema = z.object({
  params: emptyObject,
  query: emptyObject,
  body: noBody,
})

export const createPlaylistRequestSchema = z.object({
  params: emptyObject,
  query: emptyObject,
  body: nameBody,
})

export const playlistRequestSchema = z.object({
  params: playlistIdParams,
  query: emptyObject,
  body: noBody,
})

const updateBody = z
  .object({
    name: playlistName.optional(),
    visibility: z.enum(PLAYLIST_VISIBILITIES).optional(),
    description: z
      .string()
      .trim()
      .max(PLAYLIST_DESCRIPTION_MAX_LENGTH)
      .nullable()
      .optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: 'Provide at least one of name, visibility, description',
  })

export const updatePlaylistRequestSchema = z.object({
  params: playlistIdParams,
  query: emptyObject,
  body: updateBody,
})

export const duplicatePlaylistRequestSchema = z.object({
  params: playlistIdParams,
  query: emptyObject,
  body: z.object({ name: playlistName.optional() }).strict().nullish(),
})

export const addPlaylistTrackRequestSchema = z.object({
  params: playlistIdParams,
  query: emptyObject,
  body: z.object({ musicId: idParam }).strict(),
})

export const removePlaylistTrackRequestSchema = z.object({
  params: z.object({ playlistId: idParam, musicId: idParam }),
  query: emptyObject,
  body: noBody,
})

export const reorderPlaylistTracksRequestSchema = z.object({
  params: playlistIdParams,
  query: emptyObject,
  body: z
    .object({
      musicIds: z.array(idParam).max(MAX_TRACKS_PER_PLAYLIST),
    })
    .strict(),
})

export const playlistApiSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  visibility: z.enum(PLAYLIST_VISIBILITIES),
  ownerKind: z.enum(PLAYLIST_OWNER_KINDS),
  sourcePlaylistId: z.number().nullable(),
  likeCount: z.number(),
  publishedAt: z.string().nullable(),
  trackCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const playlistListResponseSchema = z.object({
  data: z.array(playlistApiSchema),
  status: z.number(),
  meta: z.object({ count: z.number() }).optional(),
})

export const playlistResponseSchema = createApiResponseSchema(playlistApiSchema)

export const playlistDetailResponseSchema = createApiResponseSchema(
  playlistApiSchema.extend({ tracks: z.array(musicCardSchema) })
)

export const playlistTrackAddedResponseSchema = createApiResponseSchema(
  z.object({
    playlistId: z.number(),
    musicId: z.number(),
    position: z.number(),
  })
)

export const playlistReorderResponseSchema = createApiResponseSchema(
  z.object({ playlistId: z.number(), musicIds: z.array(z.number()) })
)

export type PlaylistApi = z.infer<typeof playlistApiSchema>
