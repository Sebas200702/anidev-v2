/**
 * Fetches the example response of an endpoint by running its route in process.
 *
 * @module pages/_docs-registry/load-example
 * @remarks
 * No HTTP to ourselves: the route's own `GET` runs (validation, service, cache
 * and envelope included), so the example is exactly what a client receives.
 * Any failure or a slow answer degrades to the endpoint's static fixture.
 */
import { truncateJson } from '@shared/content/api-docs/json-tokens'
import { buildRequestPath } from '@shared/content/api-docs/samples'
import type { APIContext } from 'astro'
import type { RegistryEntry } from './define'

/** Array entries and string length kept in a displayed example. */
const MAX_ITEMS = 2
const MAX_STRING = 120

/** Longest wait for a live example before the fixture is shown. */
export const EXAMPLE_TIMEOUT_MS = 4000

/** A displayable example and where it came from. */
export interface LoadedExample {
  body: unknown
  source: 'live' | 'fixture'
}

const timeout = (ms: number) =>
  new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('example timed out')), ms)
  )

/**
 * Runs the endpoint's route with its example values.
 *
 * @param entry - Registry entry to run
 * @param origin - Origin used to build the request URL
 * @param timeoutMs - Wait limit, overridable for tests
 */
export const loadExample = async (
  entry: RegistryEntry,
  origin: string,
  timeoutMs = EXAMPLE_TIMEOUT_MS
): Promise<LoadedExample> => {
  const { doc, spec } = entry
  try {
    const { GET } = await spec.route()
    const url = new URL(
      `/api${buildRequestPath(doc.path, doc.example.path, doc.example.query)}`,
      origin
    )
    const context = {
      request: new Request(url),
      url,
      params: { ...doc.example.path },
      locals: {},
    } as unknown as APIContext
    const response = await Promise.race([GET(context), timeout(timeoutMs)])
    if (response.status !== 200) throw new Error(`status ${response.status}`)
    const body = truncateJson(await response.json(), MAX_ITEMS, MAX_STRING)
    return { body, source: 'live' }
  } catch {
    return { body: spec.fixture, source: 'fixture' }
  }
}
