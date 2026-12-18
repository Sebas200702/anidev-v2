/**
 * Request shape of `PUT /api/user/manga-progress`.
 *
 * @module domains/user/schemas/manga-progress-schema
 * @remarks
 * The user comes from the session, never from the body (`strict`). `page` is
 * 0-based. `chapterId` is the public chapter id of the reader URL (`1234` or
 * `n12`).
 */
import { z } from 'zod'

const MAX_PAGES = 10_000

export const mangaProgressEntrySchema = z
  .object({
    mangaId: z.number().int().positive().max(2_147_483_647),
    source: z.string().trim().min(1).max(50),
    chapterId: z.string().trim().min(1).max(20),
    chapterNumber: z.number().finite().min(0).max(100_000).nullable(),
    page: z.number().int().min(0).max(MAX_PAGES),
    pageCount: z.number().int().min(0).max(MAX_PAGES),
  })
  .strict()

export const putMangaProgressRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  body: mangaProgressEntrySchema,
})

export type MangaProgressEntry = z.infer<typeof mangaProgressEntrySchema>
