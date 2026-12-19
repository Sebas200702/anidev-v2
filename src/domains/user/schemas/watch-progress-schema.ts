/**
 * Zod schemas of the watch-progress API contract.
 *
 * @module domains/user/schemas/watch-progress-schema
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'

export const watchProgressEntrySchema = z.object({
  animeId: z.number().int().positive(),
  episodeId: z.number().int().positive(),
  episodeNumber: z.number().int().positive().optional(),
  progressSeconds: z.number().int().min(0),
  durationSeconds: z.number().int().min(0).optional(),
})

/** Optional fields of the `PUT` body: absent means today's behavior. */
const watchProgressOptionsSchema = z.object({
  /** Move the anime in the user's list when an episode is completed. */
  moveInList: z.boolean().optional(),
  /** Share of the episode that counts it as watched (clamped by the server). */
  completionThreshold: z.number().finite().optional(),
})

export const getWatchProgressRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z
    .object({ animeId: z.coerce.number().int().positive().optional() })
    .optional()
    .default({}),
  body: z.unknown().optional(),
})

export const putWatchProgressRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  body: watchProgressEntrySchema.extend(watchProgressOptionsSchema.shape),
})

const watchProgressApiEntrySchema = z.object({
  animeId: z.number(),
  episodeId: z.number(),
  episodeNumber: z.number(),
  progressSeconds: z.number(),
  durationSeconds: z.number().nullable(),
  completed: z.boolean(),
  watchedAt: z.string(),
  updatedAt: z.string(),
})

export const watchProgressResponseSchema = createApiResponseSchema(
  z.array(watchProgressApiEntrySchema)
)

export const watchProgressMutationResponseSchema = createApiResponseSchema(
  watchProgressApiEntrySchema
)

export type WatchProgressEntry = z.infer<typeof watchProgressEntrySchema>
export type WatchProgressRequest = z.infer<
  typeof putWatchProgressRequestSchema
>['body']
