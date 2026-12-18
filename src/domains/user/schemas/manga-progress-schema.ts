/**
 * Request shape of `PUT /api/user/manga-progress`.
 *
 * @module domains/user/schemas/manga-progress-schema
 * @remarks
 * The user comes from the session, never from the body (`strict`). `page` is
 * 0-based and, when `pageCount` is known (not 0), lower than it. `chapterId`
 * is the public chapter id of the reader URL (`1234` or `n12`), nothing else.
 */
import { z } from 'zod'
import { parseChapterId } from '@manga/utils/manga-chapter-id'

const MAX_PAGES = 10_000

/** Field schemas, shared with the guest-progress import. */
export const mangaProgressFields = {
  mangaId: z.number().int().positive().max(2_147_483_647),
  source: z.string().trim().min(1).max(50),
  chapterId: z
    .string()
    .max(20)
    .refine((value) => parseChapterId(value) !== undefined, {
      message: 'Invalid chapter id',
    }),
  chapterNumber: z.number().finite().min(0).max(100_000).nullable(),
  page: z.number().int().min(0).max(MAX_PAGES),
  pageCount: z.number().int().min(0).max(MAX_PAGES),
}

export const mangaProgressEntrySchema = z
  .object(mangaProgressFields)
  .strict()
  .refine((entry) => entry.pageCount === 0 || entry.page < entry.pageCount, {
    message: 'page must be lower than pageCount',
    path: ['page'],
  })

export const putMangaProgressRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  body: mangaProgressEntrySchema,
})

export type MangaProgressEntry = z.infer<typeof mangaProgressEntrySchema>
