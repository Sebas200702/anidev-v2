/**
 * @module domains/manga/tools/manga-by-id/schema
 */
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'

export const inputSchema = z.object({ id: int32IdSchema })

export const outputSchema = z.object({
  malId: z.number(),
  title: z.string(),
  titleEnglish: z.string().nullable(),
  titleJapanese: z.string().nullable(),
  type: z.string().nullable(),
  status: z.string().nullable(),
  year: z.number().nullable(),
  chapters: z.number().nullable(),
  volumes: z.number().nullable(),
  score: z.number().nullable(),
  synopsis: z.string().nullable(),
  genres: z.array(z.string()),
  themes: z.array(z.string()),
  demographics: z.array(z.string()),
})
