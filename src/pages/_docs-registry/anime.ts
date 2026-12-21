/**
 * Documented anime endpoints.
 *
 * @module pages/_docs-registry/anime
 */
import { getAnimeCarouselSchema } from '@anime/schemas/anime-carousel-schema'
import { getAnimeCharacterSchema } from '@anime/schemas/anime-character-schema'
import { getAnimeDetailsSchema } from '@anime/schemas/anime-details-schema'
import { getAnimeEpisodesSchema } from '@anime/schemas/anime-episode-schema'
import { getAnimeFullSchema } from '@anime/schemas/anime-full-schema'
import { animeListRequestSchema } from '@anime/schemas/anime-list-schema'
import { getAnimeStaffSchema } from '@anime/schemas/anime-staff-schema'
import { defineEndpoint } from './define'

const malId = 'MyAnimeList id of the anime.'
const example = { path: { malId: '1' }, query: {} }
const envelope = (data: unknown, meta: unknown = {}) => ({
  data,
  status: 200,
  meta,
})

export const animeEndpoints = [
  defineEndpoint({
    group: 'Anime',
    path: '/anime',
    summary:
      'Filtered, paginated list of anime cards. Adult-rated titles are excluded.',
    request: animeListRequestSchema,
    descriptions: {
      page: 'Page number.',
      limit: 'Page size.',
      genre: 'Genre name; repeat the key or use commas for several.',
      demographic: 'Demographic name (Shounen, Seinen...).',
      status: 'Airing status, e.g. `Finished Airing`.',
      rating: 'Age rating.',
      year: 'Release year.',
      yearFrom: 'First release year of a range.',
      yearTo: 'Last release year of a range.',
      type: 'Format: `TV`, `Movie`, `OVA`...',
      query: 'Free-text title search.',
      season: 'Airing season: `winter`, `spring`, `summer` or `fall`.',
      scoreMin: 'Lowest score to include.',
      scoreMax: 'Highest score to include.',
      producer: 'Studio ids, comma separated.',
      producerRole: 'Role of the producer filter.',
      sort: 'Sort field. `relevance` needs `query`.',
      order: 'Sort direction.',
    },
    example: { path: {}, query: { genre: 'Action', year: '2024', limit: '2' } },
    cache: 'SHORT',
    route: () => import('@/pages/api/anime/index'),
    fixture: envelope(
      [
        {
          malId: 52991,
          title: 'Sousou no Frieren',
          score: 9.24,
          type: 'TV',
          year: 2023,
        },
      ],
      { page: 1, limit: 2, total: 1, hasNext: false }
    ),
  }),
  defineEndpoint({
    group: 'Anime',
    path: '/anime/:malId',
    summary: 'Core details of one anime.',
    request: getAnimeDetailsSchema,
    descriptions: { malId },
    example,
    cache: 'LONG',
    route: () => import('@/pages/api/anime/[malId]/index'),
    fixture: envelope({
      malId: 1,
      title: 'Cowboy Bebop',
      year: 1998,
      genres: ['Action', 'Sci-Fi'],
    }),
  }),
  defineEndpoint({
    group: 'Anime',
    path: '/anime/:malId/full',
    summary:
      'Expanded details: relations, external ids, music themes, alternate titles and taxonomy.',
    request: getAnimeFullSchema,
    descriptions: { malId },
    example,
    cache: 'LONG',
    route: () => import('@/pages/api/anime/[malId]/full'),
    fixture: envelope({ malId: 1, title: 'Cowboy Bebop', relations: [] }),
  }),
  defineEndpoint({
    group: 'Anime',
    path: '/anime/:malId/characters',
    summary: 'Characters of an anime with their voice actors.',
    request: getAnimeCharacterSchema,
    descriptions: { malId },
    example,
    cache: 'LONG',
    route: () => import('@/pages/api/anime/[malId]/characters'),
    fixture: envelope([{ malId: 1, name: 'Spiegel, Spike', role: 'Main' }], {
      count: 1,
    }),
  }),
  defineEndpoint({
    group: 'Anime',
    path: '/anime/:malId/staff',
    summary: 'Production staff credited on an anime.',
    request: getAnimeStaffSchema,
    descriptions: { malId },
    example,
    cache: 'LONG',
    route: () => import('@/pages/api/anime/[malId]/staff'),
    fixture: envelope([{ malId: 1, name: 'Watanabe, Shinichiro' }]),
  }),
  defineEndpoint({
    group: 'Anime',
    path: '/anime/:malId/episodes',
    summary: 'Paginated episode list.',
    request: getAnimeEpisodesSchema,
    descriptions: { malId, page: 'Page number.', limit: 'Page size.' },
    example: { path: { malId: '1' }, query: { limit: '2' } },
    cache: 'LONG',
    route: () => import('@/pages/api/anime/[malId]/episodes/index'),
    fixture: envelope([{ number: 1, title: 'Asteroid Blues' }]),
  }),
  defineEndpoint({
    group: 'Anime',
    path: '/anime/carousel',
    summary: 'The themed selection shown on the home page. Random per call.',
    request: getAnimeCarouselSchema,
    descriptions: {},
    example: { path: {}, query: {} },
    cache: 'SHORT',
    route: () => import('@/pages/api/anime/carousel'),
    fixture: envelope([{ malId: 1, title: 'Cowboy Bebop' }], { theme: {} }),
  }),
]
