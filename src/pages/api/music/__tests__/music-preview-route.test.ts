/**
 * Route tests for `GET /api/music/[id]/preview`.
 *
 * @module pages/api/music/__tests__/music-preview-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { musicNotFound } from '@music/errors'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const { getPreviews } = vi.hoisted(() => ({ getPreviews: vi.fn() }))
vi.mock('@music/services/music-preview', () => ({
  musicPreviewService: { getPreviews },
}))

const { GET } = await import('../[id]/preview')
type RouteFn = (ctx: unknown) => Promise<Response>
const call = (id: string) =>
  (GET as RouteFn)({
    request: new Request(`http://localhost:4321/api/music/${id}/preview`),
    params: { id },
  })

beforeEach(() => vi.clearAllMocks())

describe('GET /api/music/[id]/preview', () => {
  it('returns the previews envelope', async () => {
    getPreviews.mockResolvedValue([
      {
        provider: 'deezer',
        previewUrl: 'https://p.test/a.mp3',
        trackName: 'Song',
        artistName: 'Artist',
        matchScore: 0.8,
      },
    ])
    const res = await call('42')
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(getPreviews).toHaveBeenCalledWith(42)
    expect(body.data.previews).toHaveLength(1)
  })

  it('rejects a non-numeric id with 400', async () => {
    const res = await call('abc')
    expect(res.status).toBe(400)
    expect(getPreviews).not.toHaveBeenCalled()
  })

  it('maps a missing track to 404 MUSIC_NOT_FOUND', async () => {
    getPreviews.mockRejectedValue(musicNotFound(42))
    const res = await call('42')
    expect(res.status).toBe(404)
    expect((await res.json()).code).toBe('MUSIC_NOT_FOUND')
  })
})
