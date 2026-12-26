/**
 * Showcase entries for the API docs components.
 *
 * @module shared/components/showcase/entries-api-docs
 */
import {
  CodeTabs,
  DocsHeader,
  DocsHeading,
  DocsIntro,
  DocsNav,
  EndpointCard,
  EndpointPath,
  JsonView,
  ParamsTable,
} from '@components/api-docs'
import {
  EXAMPLE_BODY,
  EXAMPLE_ENDPOINT,
  EXAMPLE_SAMPLES,
} from '@components/api-docs/fixtures'
import type { ShowcaseEntry } from './types'

const json = (name: string, label: string) =>
  ({ name, label, kind: 'json' }) as const

/** The /docs developer portal blocks. */
export const apiDocsShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'api-docs-header',
    title: 'DocsHeader',
    owner: 'shared',
    summary: 'Opening band of /docs: statement, base URL and endpoint count.',
    component: DocsHeader,
    fixture: {
      baseUrl: 'https://anidev.app/api',
      endpointCount: 19,
      updated: 'December 16, 2026',
    },
    controls: [
      { name: 'baseUrl', label: 'Base URL', kind: 'text' },
      { name: 'endpointCount', label: 'Endpoints', kind: 'number' },
      { name: 'updated', label: 'Last updated', kind: 'text' },
    ],
  },
  {
    slug: 'api-docs-heading',
    title: 'DocsHeading',
    owner: 'shared',
    summary: 'Section header of /docs: accent bar, title and faded word.',
    component: DocsHeading,
    fixture: { headingId: 'showcase-docs', title: 'Anime', kanji: 'アニメ' },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'kanji', label: 'Japanese word', kind: 'text' },
    ],
  },
  {
    slug: 'api-docs-intro',
    title: 'DocsIntro',
    owner: 'shared',
    summary: 'Base URL, envelope, errors, rate limits and caching.',
    component: DocsIntro,
    fixture: {},
    controls: [],
  },
  {
    slug: 'api-docs-nav',
    title: 'DocsNav',
    owner: 'shared',
    summary: 'Sidebar of endpoints by domain; a details menu on phones.',
    component: DocsNav,
    fixture: {
      groups: [
        {
          name: 'Anime',
          endpoints: [
            { id: 'get-anime', path: '/anime' },
            { id: 'get-anime-malid', path: '/anime/:malId' },
          ],
        },
        {
          name: 'Search',
          endpoints: [{ id: 'get-search', path: '/search' }],
        },
      ],
    },
    controls: [json('groups', 'Groups')],
  },
  {
    slug: 'api-docs-endpoint-card',
    title: 'EndpointCard',
    owner: 'shared',
    summary:
      'One endpoint: parameters, code samples, example response and the Try-it island.',
    component: EndpointCard,
    fixture: {
      endpoint: EXAMPLE_ENDPOINT,
      example: { body: EXAMPLE_BODY, source: 'fixture' },
      baseUrl: 'https://anidev.app/api',
    },
    controls: [json('endpoint', 'Endpoint'), json('example', 'Example')],
    presets: [{ label: 'no parameters', values: { 'endpoint.params': '[]' } }],
  },
  {
    slug: 'api-docs-code-tabs',
    title: 'CodeTabs',
    owner: 'shared',
    summary: 'curl, JavaScript and Python samples switched without JavaScript.',
    component: CodeTabs,
    fixture: { id: 'showcase-code-tabs', samples: EXAMPLE_SAMPLES },
    controls: [json('samples', 'Samples')],
  },
  {
    slug: 'api-docs-params-table',
    title: 'ParamsTable',
    owner: 'shared',
    summary: 'Parameters derived from a route schema.',
    component: ParamsTable,
    fixture: {
      params: EXAMPLE_ENDPOINT.params,
      caption: 'Parameters of /anime/:malId',
    },
    controls: [json('params', 'Parameters')],
    presets: [{ label: 'none', values: { params: '[]' } }],
  },
  {
    slug: 'api-docs-json-view',
    title: 'JsonView',
    owner: 'shared',
    summary: 'Colored, scrollable JSON block.',
    component: JsonView,
    fixture: {
      text: JSON.stringify(EXAMPLE_BODY, null, 2),
      label: 'Example response',
    },
    controls: [{ name: 'text', label: 'JSON text', kind: 'text' }],
  },
  {
    slug: 'api-docs-endpoint-path',
    title: 'EndpointPath',
    owner: 'shared',
    summary: 'An endpoint path with its :param segments highlighted.',
    component: EndpointPath,
    fixture: { path: '/anime/:malId/episodes/:number' },
    controls: [{ name: 'path', label: 'Path', kind: 'text' }],
  },
]
