/**
 * Request and response shapes of `GET /api/user/continue`.
 *
 * @module domains/user/schemas/continue-schema
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { pastDateField } from '@user/schemas/past-date'

const noInput = z.object({}).optional().default({})

export const getContinueRequestSchema = z.object({
  params: noInput,
  query: noInput,
  body: z.unknown().optional(),
})

const titleQuery = z.object({
  kind: z.enum(['anime', 'manga']),
  id: z.coerce.number().int().positive().max(2_147_483_647),
})

export const deleteContinueRequestSchema = z.object({
  params: noInput,
  query: titleQuery,
  body: z.unknown().optional(),
})

/** Undo of a removal; `at` is the removal date there was before it. */
export const putContinueRequestSchema = z.object({
  params: noInput,
  query: titleQuery.extend({ at: pastDateField.optional() }),
  body: z.unknown().optional(),
})

export const continueDismissResponseSchema = createApiResponseSchema(
  z.object({ removed: z.literal(true), previousAt: z.string().nullable() })
)

export const continueRestoreResponseSchema = createApiResponseSchema(
  z.object({ restored: z.literal(true) })
)

const animeItemSchema = z.object({
  kind: z.literal('anime'),
  animeId: z.number(),
  title: z.string(),
  titleEnglish: z.string().nullable().optional(),
  titleJapanese: z.string().nullable().optional(),
  posterUrl: z.string(),
  episodeId: z.number(),
  episodeNumber: z.number(),
  episodeTitle: z.string().nullable(),
  thumbnailUrl: z.string(),
  progressSeconds: z.number(),
  durationSeconds: z.number().nullable(),
  href: z.string(),
  updatedAt: z.string(),
})

const mangaItemSchema = z.object({
  kind: z.literal('manga'),
  mangaId: z.number(),
  title: z.string(),
  titleEnglish: z.string().nullable().optional(),
  titleJapanese: z.string().nullable().optional(),
  coverUrl: z.string(),
  source: z.string(),
  chapterId: z.string(),
  chapterNumber: z.number().nullable(),
  page: z.number(),
  pageCount: z.number(),
  pageImageUrl: z.string(),
  href: z.string(),
  updatedAt: z.string(),
})

export const continueItemSchema = z.discriminatedUnion('kind', [
  animeItemSchema,
  mangaItemSchema,
])

export const continueResponseSchema = createApiResponseSchema(
  z.array(continueItemSchema)
)

export type ContinueItem = z.infer<typeof continueItemSchema>
