/**
 * Zod schemas for the manga chapter list payload.
 *
 * @module domains/manga/schemas/manga-chapters-schema
 */
import { parseChapterId } from '@manga/utils/manga-chapter-id'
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
  volume: z.number().nullable().optional(),
  publishedAt: z.string().nullable().optional(),
  thumbnailUrl: z.string().optional(),
})

/** Chapter list of one language plus the hydration flag. */
export const mangaChaptersStateSchema = z.object({
  chapters: z.array(mangaChapterItemSchema),
  languages: z.array(z.object({ language: z.string(), count: z.number() })),
  pending: z.boolean(),
  missing: z
    .array(
      z.object({
        id: z.string(),
        number: z.number(),
        title: z.string().nullable(),
        volume: z.number().nullable(),
      })
    )
    .optional(),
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

/** Pages of one chapter; empty `pages` (and no `text`) means "nothing to read right now". */
export const mangaPagesStateSchema = z.object({
  chapter: z
    .object({ id: z.number(), number: z.number(), language: z.string() })
    .optional(),
  provider: z.string().nullable(),
  providers: z.array(z.string()).optional(),
  format: z.enum(['images', 'text']).optional(),
  pages: z.array(z.object({ index: z.number(), url: z.string() })),
  text: z.array(z.string()).optional(),
})

export const chapterIdSchema = z.string().transform((value, context) => {
  const parsed = parseChapterId(value)
  if (parsed) return parsed
  context.addIssue({ code: 'custom', message: 'Invalid chapter id' })
  return z.NEVER
})

/**
 * **Request schema** for `GET /api/manga/:malId/chapters/:chapterId/pages`.
 *
 * `chapterId` is a stored id or a numbered one (`n12`); `lang` is the language
 * preferred for a numbered one.
 */
export const getMangaPagesSchema = z.object({
  params: z.object({ malId: int32IdSchema, chapterId: chapterIdSchema }),
  query: z
    .object({
      lang: z.string().trim().min(2).max(12).optional(),
      provider: z.string().trim().min(1).max(64).optional(),
    })
    .optional()
    .default({}),
  body: z.unknown().optional(),
})

/** **Response schema** — `{ data: MangaPagesState }` envelope. */
export const mangaPagesResponseSchema = createApiResponseSchema(
  mangaPagesStateSchema
)

/** **Request schema** for `GET /api/manga/image/:token`. */
export const mangaImageRequestSchema = z.object({
  params: z.object({ token: z.string().min(10).max(4096) }),
  query: z
    .object({ size: z.enum(['original', 'light']).optional() })
    .optional()
    .default({}),
  body: z.unknown().optional(),
})

/** **Request schema** for `GET /api/manga/:malId/chapters/:chapterId/next`. */
export const getMangaNextChapterSchema = z.object({
  params: z.object({ malId: int32IdSchema, chapterId: chapterIdSchema }),
  query: z.object({}).optional().default({}),
  body: z.unknown().optional(),
})

/** **Response schema** — the next chapter, or `null` after the last one. */
export const mangaNextChapterResponseSchema = createApiResponseSchema(
  z
    .object({
      id: z.union([z.number(), z.string()]),
      number: z.number(),
      volume: z.number().nullable(),
    })
    .nullable()
)
