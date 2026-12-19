/**
 * Documented search endpoints.
 *
 * @module pages/_docs-registry/search
 */
import { catalogSearchRequestSchema } from '@search/schemas/catalog-search-schema'
import { searchTrendingRequestSchema } from '@search/schemas/search-trending-schema'
import { defineEndpoint } from './define'

export const searchEndpoints = [
  defineEndpoint({
    group: 'Search',
    path: '/search',
    summary:
      'Search a catalog by text. Closest matches first, then the most popular.',
    request: catalogSearchRequestSchema,
    descriptions: {
      q: 'Search text. Characters and staff need at least 2 characters.',
      type: 'Catalog to search.',
      page: 'Page number.',
      limit: 'Page size.',
    },
    example: { path: {}, query: { q: 'bebop', type: 'anime', limit: '2' } },
    cache: 'SHORT',
    route: () => import('@/pages/api/search/index'),
    fixture: {
      data: [{ malId: 1, title: 'Cowboy Bebop', type: 'TV' }],
      status: 200,
      meta: { page: 1, total: 1, hasNext: false },
    },
  }),
  defineEndpoint({
    group: 'Search',
    path: '/search/trending',
    summary: 'Searches people are running right now.',
    request: searchTrendingRequestSchema,
    descriptions: { limit: 'Entries to return.' },
    example: { path: {}, query: { limit: '3' } },
    cache: 'SHORT',
    route: () => import('@/pages/api/search/trending'),
    fixture: {
      data: [
        { type: 'anime', query: 'frieren', href: '/search/anime?q=frieren' },
      ],
      status: 200,
      meta: {},
    },
  }),
]
