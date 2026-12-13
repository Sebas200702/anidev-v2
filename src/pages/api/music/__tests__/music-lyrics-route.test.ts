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

const { GET } = await import('../[id]/lyrics')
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
  it('returns the lyrics envelope and forwards the cut', async () => {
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
    expect(getLyrics).toHaveBeenCalledWith(42, 'version:7', undefined)
    expect(body.data.lyrics.lines).toHaveLength(1)
    expect(body.data.cutStatus).toBe('pending')
  })

  it('answers null lyrics when none exist', async () => {
    getLyrics.mockResolvedValue({ lyrics: null })
    const res = await call('42')
    expect(res.status).toBe(200)
    expect((await res.json()).data.lyrics).toBeNull()
  })

  it('rejects a malformed cut with 400', async () => {
    const res = await call('42', '?cut=bogus')
    expect(res.status).toBe(400)
    expect(getLyrics).not.toHaveBeenCalled()
  })

  it('maps a missing track to 404 MUSIC_NOT_FOUND', async () => {
    getLyrics.mockRejectedValue(musicNotFound(42))
    const res = await call('42')
    expect(res.status).toBe(404)
    expect((await res.json()).code).toBe('MUSIC_NOT_FOUND')
  })
})
