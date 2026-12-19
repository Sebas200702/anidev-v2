/**
 * Documented character, person, producer and playlist endpoints.
 *
 * @module pages/_docs-registry/people
 */
import {
  characterSearchRequestSchema,
  getCharacterSchema,
} from '@people/schemas/character-schema'
import { getPersonSchema } from '@people/schemas/person-schema'
import { getProducerSchema } from '@producer/schemas/producer-schema'
import { publishedPlaylistsRequestSchema } from '@user/schemas/playlist-public-schema'
import { defineEndpoint } from './define'

const envelope = (data: unknown, meta: unknown = {}) => ({
  data,
  status: 200,
  meta,
})
const page = { page: 'Page number.', limit: 'Page size.' }
const malId = (what: string) => ({ malId: `MyAnimeList id of the ${what}.` })

export const peopleEndpoints = [
  defineEndpoint({
    group: 'People',
    path: '/characters',
    summary: 'Character search by name.',
    request: characterSearchRequestSchema,
    descriptions: { ...page, query: 'Name to look for.' },
    example: { path: {}, query: { query: 'lelouch', limit: '2' } },
    cache: 'SHORT',
    route: () => import('@/pages/api/characters/index'),
    fixture: envelope([{ malId: 417, name: 'Lelouch Lamperouge' }]),
  }),
  defineEndpoint({
    group: 'People',
    path: '/characters/:malId',
    summary: 'One character.',
    request: getCharacterSchema,
    descriptions: malId('character'),
    example: { path: { malId: '1' }, query: {} },
    cache: 'LONG',
    route: () => import('@/pages/api/characters/[malId]/index'),
    fixture: envelope({ malId: 1, name: 'Spiegel, Spike' }),
  }),
  defineEndpoint({
    group: 'People',
    path: '/people/:malId',
    summary: 'A person: voice actor or staff member.',
    request: getPersonSchema,
    descriptions: malId('person'),
    example: { path: { malId: '1' }, query: {} },
    cache: 'LONG',
    route: () => import('@/pages/api/people/[malId]/index'),
    fixture: envelope({ malId: 1, name: 'Seki, Toshihiko' }),
  }),
  defineEndpoint({
    group: 'People',
    path: '/producers/:malId',
    summary: 'A studio or producer.',
    request: getProducerSchema,
    descriptions: malId('producer'),
    example: { path: { malId: '1' }, query: {} },
    cache: 'LONG',
    route: () => import('@/pages/api/producers/[malId]/index'),
    fixture: envelope({ malId: 1, name: 'Studio Pierrot' }),
  }),
  defineEndpoint({
    group: 'People',
    path: '/playlists',
    summary: 'Published playlists.',
    request: publishedPlaylistsRequestSchema,
    descriptions: { q: 'Filter by playlist name.', page: 'Page number.' },
    example: { path: {}, query: {} },
    cache: 'none',
    route: () => import('@/pages/api/playlists/index'),
    fixture: envelope([], { count: 0, page: 1, pageSize: 20 }),
  }),
]
