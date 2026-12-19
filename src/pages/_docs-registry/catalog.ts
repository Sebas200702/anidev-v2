/**
 * Documented manga and music endpoints.
 *
 * @module pages/_docs-registry/catalog
 */
import { mangaListRequestSchema } from '@manga/schemas/manga-schema'
import { getMangaDetailsSchema } from '@manga/schemas/manga-details-schema'
import { getMusicSchema } from '@music/schemas/api-schema'
import { musicListRequestSchema } from '@music/schemas/music-list-schema'
import { defineEndpoint } from './define'

const envelope = (data: unknown, meta: unknown = {}) => ({
  data,
  status: 200,
  meta,
})
const page = { page: 'Page number.', limit: 'Page size.' }
const years = {
  year: 'Release year.',
  yearFrom: 'First release year of a range.',
  yearTo: 'Last release year of a range.',
}
const malId = (what: string) => ({ malId: `MyAnimeList id of the ${what}.` })

export const catalogEndpoints = [
  defineEndpoint({
    group: 'Manga',
    path: '/manga',
    summary: 'Filtered, paginated list of printed works.',
    request: mangaListRequestSchema,
    descriptions: {
      ...page,
      ...years,
      type: 'Format: `Manga`, `Manhwa`, `Light Novel`...',
      genre: 'Genre name; repeat the key or use commas for several.',
      theme: 'Theme name.',
      demographic: 'Demographic name.',
      status: 'Publishing status.',
      query: 'Free-text title search.',
      scoreMin: 'Lowest score to include.',
      scoreMax: 'Highest score to include.',
      magazine: 'Serialization magazine ids, comma separated.',
      sort: 'Sort field.',
      order: 'Sort direction.',
    },
    example: { path: {}, query: { limit: '2' } },
    cache: 'SHORT',
    route: () => import('@/pages/api/manga/index'),
    fixture: envelope([{ malId: 2, title: 'Berserk' }], { page: 1 }),
  }),
  defineEndpoint({
    group: 'Manga',
    path: '/manga/:malId',
    summary: 'Details of one printed work.',
    request: getMangaDetailsSchema,
    descriptions: malId('manga'),
    example: { path: { malId: '2' }, query: {} },
    cache: 'LONG',
    route: () => import('@/pages/api/manga/[malId]/index'),
    fixture: envelope({ malId: 2, title: 'Berserk' }),
  }),
  defineEndpoint({
    group: 'Music',
    path: '/music',
    summary: 'Opening and ending themes, filtered and paginated.',
    request: musicListRequestSchema,
    descriptions: {
      ...page,
      ...years,
      type: 'Theme kind: `OP`, `ED` or `UNK` (or opening, ending, unknown).',
      query: 'Free-text title or artist search.',
      provider: 'Streaming providers to require, comma separated.',
      sort: 'Sort field.',
    },
    example: { path: {}, query: { limit: '2' } },
    cache: 'SHORT',
    route: () => import('@/pages/api/music/index'),
    fixture: envelope([{ id: 1, title: 'Tank!' }], { page: 1 }),
  }),
  defineEndpoint({
    group: 'Music',
    path: '/music/:id',
    summary: 'One theme by internal id.',
    request: getMusicSchema,
    descriptions: { id: 'Internal id of the theme.' },
    example: { path: { id: '1' }, query: {} },
    cache: 'LONG',
    route: () => import('@/pages/api/music/[id]'),
    fixture: envelope({ id: 1, title: 'Tank!' }),
  }),
]
