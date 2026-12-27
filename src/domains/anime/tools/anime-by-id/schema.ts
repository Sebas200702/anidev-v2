/**
 * @module domains/anime/tools/anime-by-id/schema
 */
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'

export const inputSchema = z.object({ id: int32IdSchema })

export const outputSchema = z.object({
  malId: z.number(),
  title: z.string(),
  year: z.number().nullable(),
  status: z.string().nullable(),
  genres: z.array(z.string()),
  themes: z.array(z.string()),
  demographics: z.array(z.string()),
  synopsis: z.string().nullable(),
})
