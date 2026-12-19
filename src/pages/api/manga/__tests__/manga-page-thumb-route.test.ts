/**
 * Route tests for `GET /api/manga/:malId/page-thumb`.
 *
 * @module pages/api/manga/__tests__/manga-page-thumb-route
 * @remarks Real validation wrapper; only the service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const resolve = vi.hoisted(() => vi.fn())
vi.mock('@manga/services/manga-page-thumb', () => ({
  mangaPageThumbService: { resolve },
}))

const { GET } = await import('@/pages/api/manga/[malId]/page-thumb')

const call = (malId: string, query: string) =>
  (GET as unknown as (ctx: unknown) => Promise<Response>)({
    params: { malId },
    request: new Request(
      `http://localhost:4321/api/manga/${malId}/page-thumb${query}`
    ),
    url: new URL(`http://localhost:4321/api/manga/${malId}/page-thumb${query}`),
  })

beforeEach(() => vi.clearAllMocks())

describe('GET /api/manga/:malId/page-thumb', () => {
  it('redirects to the freshly signed page, cached privately for 5 minutes', async () => {
    resolve.mockResolvedValue('/api/manga/image/abc.def?size=light')
    const response = await call('13', '?source=mangadex&chapter=5&page=2')
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe(
      '/api/manga/image/abc.def?size=light'
    )
    expect(response.headers.get('cache-control')).toBe('private, max-age=300')
    expect(resolve).toHaveBeenCalledWith(13, { kind: 'stored', id: 5 }, 2)
  })

  it('redirects to the cover the service falls back to', async () => {
    resolve.mockResolvedValue('/media/manga/13/cover/large')
    const response = await call('13', '?source=mangadex&chapter=n4&page=0')
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('/media/manga/13/cover/large')
    expect(resolve).toHaveBeenCalledWith(13, { kind: 'numbered', number: 4 }, 0)
  })

  it('rejects malformed params with 400', async () => {
    for (const [id, query] of [
      ['abc', '?source=a&chapter=5&page=0'],
      ['13', '?chapter=5&page=0'],
      ['13', '?source=a&page=0'],
      ['13', '?source=a&chapter=zzz&page=0'],
      ['13', '?source=a&chapter=5&page=-1'],
      ['13', '?source=a&chapter=5&page=x'],
      ['13', '?source=a&chapter=5'],
    ] as const) {
      expect((await call(id, query)).status).toBe(400)
    }
    expect(resolve).not.toHaveBeenCalled()
  })

  it('maps an unexpected failure to an error response', async () => {
    resolve.mockRejectedValue(new Error('boom'))
    const response = await call('13', '?source=a&chapter=5&page=0')
    expect(response.status).toBe(500)
  })
})
