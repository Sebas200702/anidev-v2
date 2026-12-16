import { describe, expect, it } from 'vitest'
import { loadExample } from '../../../pages/_docs-registry/load-example'
import type { RegistryEntry } from '../../../pages/_docs-registry'

const entry = (
  GET: (context: { request: Request; params: object }) => Promise<Response>,
  fixture: unknown = { fixture: true }
) =>
  ({
    doc: {
      path: '/anime/:malId',
      example: { path: { malId: '1' }, query: { limit: '2' } },
    },
    spec: { route: async () => ({ GET }), fixture },
  }) as unknown as RegistryEntry

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

describe('loadExample', () => {
  it('calls the route in process with the example request', async () => {
    let seen = ''
    const result = await loadExample(
      entry(async ({ request, params }) => {
        seen = `${request.url} ${JSON.stringify(params)}`
        return json({ data: [1, 2, 3], status: 200 })
      }),
      'https://x.test'
    )
    expect(seen).toBe('https://x.test/api/anime/1?limit=2 {"malId":"1"}')
    expect(result).toEqual({
      source: 'live',
      body: { data: [1, 2, '… 1 more'], status: 200 },
    })
  })

  it.each([
    ['a non-200 answer', async () => json({ error: 'x' }, 500)],
    [
      'a throw',
      async () => {
        throw new Error('db down')
      },
    ],
    ['a body that is not JSON', async () => new Response('<html>')],
  ])('falls back to the fixture on %s', async (_name, GET) => {
    expect(await loadExample(entry(GET), 'https://x.test')).toEqual({
      source: 'fixture',
      body: { fixture: true },
    })
  })

  it('falls back when the route is too slow', async () => {
    const slow = () => new Promise<Response>(() => undefined)
    const result = await loadExample(entry(slow), 'https://x.test', 20)
    expect(result.source).toBe('fixture')
  })
})
