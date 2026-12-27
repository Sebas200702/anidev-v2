/**
 * @module domains/search/tools/search-catalog/tool
 * @remarks Reads through `catalogSearchService`, the search of the site. The
 * query is a bound value of the search, never part of its SQL.
 */
import { defineTool } from '@ai/tools'
import { PEOPLE_SEARCH_MIN_LENGTH } from '@people/constants'
import {
  CATALOG_SEARCH_PEOPLE_TYPES,
  SEARCH_QUERY_MIN_LENGTH,
} from '@search/constants'
import { catalogSearchService } from '@search/services/catalog-search'
import { applyFloor } from './floor'
import { inputSchema, outputSchema } from './schema'
import { toHits } from './shape'

const DEFAULT_RESULTS = 5
/** Longer than the usual: the floor may add one lookup per result. */
const TIMEOUT_MS = 10_000
/** When the floor checks end, early enough to answer within the limit. */
const FLOOR_DEADLINE_MS = 8_000

const minimumOf = (catalog: string) =>
  (CATALOG_SEARCH_PEOPLE_TYPES as readonly string[]).includes(catalog)
    ? PEOPLE_SEARCH_MIN_LENGTH
    : SEARCH_QUERY_MIN_LENGTH

export const searchCatalogTool = defineTool({
  name: 'search_catalog',
  description:
    'Searches one catalog by name: anime, manga, music (songs), characters, ' +
    'artists, staff, studios or magazines. Only anime, manga, characters ' +
    'and staff ids are accepted by the *_by_id tools; no tool accepts the ' +
    'other ids.',
  inputSchema,
  outputSchema,
  zeroMeansUnknown: ['year'],
  timeoutMs: TIMEOUT_MS,
  run: async ({ query, catalog, limit = DEFAULT_RESULTS }) => {
    const minimum = minimumOf(catalog)
    if (query.length < minimum) {
      return {
        error: `query too short: ${catalog} needs at least ${minimum} characters`,
      }
    }
    const deadline = Date.now() + FLOOR_DEADLINE_MS
    const request = { q: query, type: catalog, page: 1, limit }
    const { value } = await catalogSearchService.search(request)
    const list = await applyFloor(value, toHits(value), deadline)
    // The staff total counts people the floor hides.
    return { total: value.type === 'staff' ? undefined : value.total, list }
  },
})
