/**
 * @module domains/search/tools/search-catalog/schema
 */
import { CATALOG_SEARCH_API_TYPES } from '@search/constants'
import { queryText } from '@shared/schemas/query-schema'
import { z } from 'zod'

const MAX_RESULTS = 10

export const inputSchema = z.object({
  query: queryText(1, 100),
  catalog: z.enum(CATALOG_SEARCH_API_TYPES),
  limit: z.number().int().min(1).max(MAX_RESULTS).optional(),
})

const text = z.string().nullable().optional()

/** One shape for every catalog; each fills the fields its cards carry. */
export const hitSchema = z.object({
  /** What `anime_by_id`, `manga_by_id`, `character_by_id`… take. */
  id: z.number(),
  name: z.string().nullable(),
  alternativeName: text,
  type: text,
  year: z.number().nullable().optional(),
  role: text,
  /** The anime or manga it is best known from. */
  work: text,
  artists: z.array(z.string()).optional(),
  song: text,
  birthday: text,
  established: text,
})

export const outputSchema = z.object({
  error: z.string().optional(),
  total: z.number().optional(),
  list: z.array(hitSchema).optional(),
})

export type Hit = z.input<typeof hitSchema>
