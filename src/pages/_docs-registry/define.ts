/**
 * Builds documented endpoints from route request schemas.
 *
 * @module pages/_docs-registry/define
 * @remarks
 * Lives under `pages/` (ignored by the router because of the underscore)
 * because it imports domain schemas and route modules, which `src/shared/`
 * must not. The parameter table is derived from the schema; only the prose is
 * written by hand, and the tests fail when the two stop matching.
 */
import { deriveParams } from '@shared/content/api-docs/derive-params'
import type { EndpointDoc, ExampleValues } from '@shared/content/api-docs/types'
import type { APIRoute } from 'astro'
import type { z } from 'zod'

/** What an owner declares per endpoint. */
export interface EndpointSpec {
  group: string
  /** Path relative to `/api`. */
  path: string
  summary: string
  /** Request schema (`{ params, query }`); `null` for parameterless routes. */
  request: z.ZodType | null
  /** One sentence per schema field; keys must match the schema. */
  descriptions: Readonly<Record<string, string>>
  example: ExampleValues
  cache: EndpointDoc['cache']
  /** Lazy route module: the example response comes from its `GET`. */
  route: () => Promise<{ GET: APIRoute }>
  /** Shown when the live call fails. */
  fixture: unknown
}

/** A documented endpoint with the code that serves its example. */
export interface RegistryEntry {
  doc: EndpointDoc
  spec: EndpointSpec
}

/** Anchor id of an endpoint: `get-anime-malid-full`. */
export const endpointId = (path: string) =>
  `get-${path
    .replace(/^\//, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/-$/, '')
    .toLowerCase()}`

/** Derives the parameter table from the schema and attaches the prose. */
export const defineEndpoint = (spec: EndpointSpec): RegistryEntry => ({
  spec,
  doc: {
    id: endpointId(spec.path),
    group: spec.group,
    method: 'GET',
    path: spec.path,
    summary: spec.summary,
    params: (spec.request ? deriveParams(spec.request) : []).map((param) => ({
      ...param,
      description: spec.descriptions[param.name] ?? '',
    })),
    example: spec.example,
    cache: spec.cache,
  },
})
