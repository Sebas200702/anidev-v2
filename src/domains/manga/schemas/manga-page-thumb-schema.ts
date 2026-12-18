/**
 * Request shape of `GET /api/manga/:malId/page-thumb`.
 *
 * @module domains/manga/schemas/manga-page-thumb-schema
 */
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'
import { chapterIdSchema } from './manga-chapters-schema'

export const getMangaPageThumbSchema = z.object({
  params: z.object({ malId: int32IdSchema }),
  query: z.object({
    source: z.string().trim().min(1).max(50),
    chapter: chapterIdSchema,
    page: z.coerce.number().int().min(0).max(10_000),
  }),
  body: z.unknown().optional(),
})
