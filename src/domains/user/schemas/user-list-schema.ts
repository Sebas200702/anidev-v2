/**
 * Zod schemas for the relational user anime list API.
 *
 * @module domains/user/schemas/user-list-schema
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { queryBoolean } from '@shared/schemas/query-schema'
import { countField, idField } from '@shared/schemas/text-fields'
import { pastDateField } from '@user/schemas/past-date'

export const userListStatusSchema = z.enum([
  'watching',
  'completed',
  'plan_to_watch',
  'on_hold',
  'dropped',
])

export const userListEntrySchema = z.object({
  animeId: idField,
  // No defaults here: omitted fields must not overwrite an existing row on
  // update. Defaults for a brand-new row are applied by the repository insert.
  status: userListStatusSchema.optional(),
  isFavorite: z.boolean().optional(),
  score: z.number().min(1).max(10).nullable().optional(),
  episodesWatched: countField.nullable().optional(),
  // Sent when a removal is undone, so the entry keeps its place.
  addedAt: pastDateField.optional(),
  updatedAt: pastDateField.optional(),
})

const userListApiEntrySchema = z.object({
  animeId: z.number(),
  status: userListStatusSchema,
  isFavorite: z.boolean(),
  score: z.number().nullable(),
  episodesWatched: z.number().nullable(),
  addedAt: z.string(),
  updatedAt: z.string(),
})

export const userListRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  body: userListEntrySchema,
})

export const userListDeleteRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  body: z.object({ animeId: idField }),
})

export const getUserListRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z
    .object({
      status: userListStatusSchema.optional(),
      isFavorite: queryBoolean(),
    })
    .optional()
    .default({}),
  body: z.unknown().optional(),
})

export const userListResponseSchema = z.object({
  data: z.array(userListApiEntrySchema),
  status: z.number(),
  meta: z.object({ count: z.number() }).optional(),
})

export const userListMutationResponseSchema = createApiResponseSchema(
  userListApiEntrySchema
)

export const userListDeleteResponseSchema = createApiResponseSchema(
  z.object({
    removed: z.boolean(),
    // Previous row so clients can offer undo; null when nothing was stored.
    entry: userListApiEntrySchema.nullable(),
  })
)

export type UserListEntry = z.infer<typeof userListEntrySchema>
export type UserListStatus = z.infer<typeof userListStatusSchema>
