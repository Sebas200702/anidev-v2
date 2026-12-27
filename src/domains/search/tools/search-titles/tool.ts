/**
 * @module domains/search/tools/search-titles/tool
 * @remarks Reads through `catalogSearchService`, whose lists keep the parental
 * floor. The query is a bound value of the search, never part of its SQL.
 */
import { defineTool } from '@ai/tools'
import { catalogSearchQuerySchema } from '@search/schemas/catalog-search-schema'
import { catalogSearchService } from '@search/services/catalog-search'
import { z } from 'zod'

const MAX_RESULTS = 10
const DEFAULT_RESULTS = 5

export const searchTitlesTool = defineTool({
  name: 'search_titles',
  description: 'Finds anime or manga by title, to get their MyAnimeList ids.',
  inputSchema: z.object({
    query: catalogSearchQuerySchema.shape.q,
    catalog: z.enum(['anime', 'manga']),
    limit: z.number().int().min(1).max(MAX_RESULTS).optional(),
  }),
  outputSchema: z.object({
    total: z.number(),
    list: z.array(
      z.object({
        malId: z.number(),
        title: z.string(),
        titleEnglish: z.string().nullable().optional(),
        type: z.string().nullable(),
        year: z.number().nullable(),
      })
    ),
  }),
  zeroMeansUnknown: ['year'],
  run: async ({ query, catalog, limit = DEFAULT_RESULTS }) => {
    const page = { q: query, type: catalog, page: 1, limit }
    return (await catalogSearchService.search(page)).value
  },
})
