/**
 * Zod schemas for the manga chapter list payload.
 *
 * @module domains/manga/schemas/manga-chapters-schema
 */
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'

/** One readable chapter; provider refs never reach the client. */
export const mangaChapterItemSchema = z.object({
  id: z.number(),
  number: z.number(),
  language: z.string(),
  title: z.string().nullable(),
  pageCount: z.number().nullable(),
  providers: z.array(z.string()),
})

/** Chapter list of one language plus the hydration flag. */
export const mangaChaptersStateSchema = z.object({
  chapters: z.array(mangaChapterItemSchema),
  languages: z.array(z.object({ language: z.string(), count: z.number() })),
  pending: z.boolean(),
})

/**
 * **Request schema** for `GET /api/manga/:malId/chapters`.
 *
 * `lang` is an optional canonical BCP-47 language (`en`, `es-419`, `pt-BR`).
 */
export const getMangaChaptersSchema = z.object({
  params: z.object({ malId: int32IdSchema }),
  query: z
    .object({ lang: z.string().trim().min(2).max(12).optional() })
    .optional()
    .default({}),
  body: z.unknown().optional(),
})

/** **Response schema** — `{ data: MangaChaptersState }` envelope. */
export const mangaChaptersResponseSchema = createApiResponseSchema(
  mangaChaptersStateSchema
)
