/**
 * Route tests for `/api/user/queue/next`.
 *
 * @module pages/api/user/__tests__/queue-next-route
 * @remarks
 * Real validation and error handling; only the service is mocked. The route
 * is public: no session is needed.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const m = vi.hoisted(() => ({ nextAnime: vi.fn(), nextManga: vi.fn() }))
vi.mock('@user/services/queue-next', () => ({
  queueNextService: { forAnime: m.nextAnime, forManga: m.nextManga },
}))

const { GET: next } = await import('@/pages/api/user/queue/next')
const callNext = createUserRouteCaller('/api/user/queue/next')
const signedOut = { locals: {} }

beforeEach(() => vi.clearAllMocks())

describe('GET /api/user/queue/next', () => {
  it.each(['?kind=music&id=1', '?kind=anime&id=0', '?kind=anime', '?id=4'])(
    'rejects %s with 400',
    async (query) => {
      expect((await callNext(next, { query })).status).toBe(400)
      expect(m.nextAnime).not.toHaveBeenCalled()
    }
  )

  it('answers the sequel of an anime without a session', async () => {
    m.nextAnime.mockResolvedValue({ malId: 25777, title: 'S2' })
    const response = await callNext(next, {
      query: '?kind=anime&id=16498',
      ...signedOut,
    })
    expect(response.status).toBe(200)
    expect(m.nextAnime).toHaveBeenCalledWith(16498)
    expect((await response.json()).data).toEqual({
      kind: 'anime',
      item: { malId: 25777, title: 'S2' },
    })
    expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  })

  it('answers the sequel of a manga', async () => {
    m.nextManga.mockResolvedValue({ malId: 3, title: 'Berserk 2' })
    const response = await callNext(next, { query: '?kind=manga&id=2' })
    expect(m.nextManga).toHaveBeenCalledWith(2)
    expect((await response.json()).data.item).toEqual({
      malId: 3,
      title: 'Berserk 2',
    })
  })

  it('answers a null item when nothing continues the title', async () => {
    m.nextAnime.mockResolvedValue(null)
    const response = await callNext(next, { query: '?kind=anime&id=1' })
    expect(response.status).toBe(200)
    expect((await response.json()).data.item).toBeNull()
  })

  it('answers 500 when the service fails', async () => {
    m.nextAnime.mockRejectedValue(new Error('down'))
    expect((await callNext(next, { query: '?kind=anime&id=1' })).status).toBe(
      500
    )
  })
})
