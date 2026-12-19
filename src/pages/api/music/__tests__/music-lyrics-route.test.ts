/**
 * Route tests for `GET /api/music/[id]/lyrics`.
 *
 * @module pages/api/music/__tests__/music-lyrics-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { musicNotFound } from '@music/errors'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const { getLyrics } = vi.hoisted(() => ({ getLyrics: vi.fn() }))
vi.mock('@music/services/music-lyrics', () => ({
  musicLyricsService: { getLyrics },
}))

const { GET } = await import('@/pages/api/music/[id]/lyrics')
type RouteFn = (ctx: unknown) => Promise<Response>
const call = (id: string, query = '') =>
  (GET as RouteFn)({
    request: new Request(
      `http://localhost:4321/api/music/${id}/lyrics${query}`
    ),
    params: { id },
  })

beforeEach(() => vi.clearAllMocks())

describe('GET /api/music/[id]/lyrics', () => {
  it('returns the lyrics envelope with no-store when cutStatus is pending', async () => {
    getLyrics.mockResolvedValue({
      lyrics: {
        source: 'lrclib',
        synced: true,
        aligned: false,
        lines: [{ timeMs: 1000, text: 'a' }],
      },
      cutStatus: 'pending',
    })
    const res = await call('42', '?cut=version:7')
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(getLyrics).toHaveBeenCalledWith(42, 'version:7')
    expect(body.data.lyrics.lines).toHaveLength(1)
    expect(body.data.cutStatus).toBe('pending')
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })

  it('answers null lyrics with LONG public cache headers when final', async () => {
    getLyrics.mockResolvedValue({ lyrics: null })
    const res = await call('42')
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
    )
    expect((await res.json()).data.lyrics).toBeNull()
  })

  it('caches ready aligned lyrics with LONG public cache headers', async () => {
    getLyrics.mockResolvedValue({
      lyrics: {
        source: 'lrclib',
        synced: true,
        aligned: true,
        lines: [{ timeMs: 1000, text: 'a' }],
      },
      cutStatus: 'ready',
    })
    const res = await call('42', '?cut=version:7')
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
    )
  })

  it('rejects a malformed cut with 400 and no-store', async () => {
    const res = await call('42', '?cut=bogus')
    expect(res.status).toBe(400)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(getLyrics).not.toHaveBeenCalled()
  })

  it('maps a missing track to 404 MUSIC_NOT_FOUND with no-store', async () => {
    getLyrics.mockRejectedValue(musicNotFound(42))
    const res = await call('42')
    expect(res.status).toBe(404)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect((await res.json()).code).toBe('MUSIC_NOT_FOUND')
  })
})
