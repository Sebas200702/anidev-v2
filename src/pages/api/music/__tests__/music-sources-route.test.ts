/**
 * Route tests for `GET /api/music/[id]/sources`.
 *
 * @module pages/api/music/__tests__/music-sources-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { musicNotFound } from '@music/errors'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const { getSources } = vi.hoisted(() => ({ getSources: vi.fn() }))
vi.mock('@music/services/music-sources', () => ({
  musicSourceService: { getSources },
}))

const { GET } = await import('@/pages/api/music/[id]/sources')
type RouteFn = (ctx: unknown) => Promise<Response>
const call = (id: string) =>
  (GET as RouteFn)({
    request: new Request(`http://localhost:4321/api/music/${id}/sources`),
    params: { id },
  })

beforeEach(() => vi.clearAllMocks())

describe('GET /api/music/[id]/sources', () => {
  it('returns the sources envelope with LONG public cache headers', async () => {
    getSources.mockResolvedValue([
      { provider: 'stored', audioUrl: 'https://a.moe/1.ogg' },
    ])
    const res = await call('42')
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(getSources).toHaveBeenCalledWith(42)
    expect(body.data.sources).toHaveLength(1)
    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
    )
  })

  it('rejects a non-numeric id with 400 and no-store', async () => {
    const res = await call('abc')
    expect(res.status).toBe(400)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(getSources).not.toHaveBeenCalled()
  })

  it('maps a missing track to 404 MUSIC_NOT_FOUND with no-store', async () => {
    getSources.mockRejectedValue(musicNotFound(42))
    const res = await call('42')
    expect(res.status).toBe(404)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect((await res.json()).code).toBe('MUSIC_NOT_FOUND')
  })
})
