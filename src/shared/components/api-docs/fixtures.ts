/**
 * Static fixtures for the docs components' showcase entries.
 *
 * @module shared/components/api-docs/fixtures
 */
import { buildSamples } from '@shared/content/api-docs/samples'
import type { EndpointDoc } from '@shared/content/api-docs/types'

export const EXAMPLE_ENDPOINT: EndpointDoc = {
  id: 'get-anime-malid',
  group: 'Anime',
  method: 'GET',
  path: '/anime/:malId',
  summary: 'Core details of one anime.',
  params: [
    {
      name: 'malId',
      in: 'path',
      type: 'integer',
      required: true,
      constraints: '1 to 2147483647',
      description: 'MyAnimeList id of the anime.',
    },
    {
      name: 'sort',
      in: 'query',
      type: 'enum',
      required: false,
      options: ['score', 'year'],
      defaultValue: 'score',
      description: 'Sort field.',
    },
  ],
  example: { path: { malId: '1' }, query: {} },
  cache: 'LONG',
}
export const EXAMPLE_BODY = {
  data: { malId: 1, title: 'Cowboy Bebop', year: 1998 },
  status: 200,
  meta: { stale: false },
}
export const EXAMPLE_SAMPLES = buildSamples('https://anidev.app/api/anime/1')
