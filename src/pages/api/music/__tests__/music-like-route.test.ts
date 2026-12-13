/**
 * Route tests for `PUT|DELETE /api/music/[id]/like`.
 *
 * @module pages/api/music/__tests__/music-like-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { musicNotFound } from '@music/errors'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const { like, unlike, enforceRateLimit } = vi.hoisted(() => ({
  like: vi.fn(),
  unlike: vi.fn(),
  enforceRateLimit: vi.fn(),
}))
vi.mock('@music/services/music-like', () => ({
  musicLikeService: { like, unlike },
}))
vi.mock('@middleware/rate-limit', () => ({
  enforceRateLimit,
  getClientIp: () => '1.2.3.4',
}))

const { PUT, DELETE } = await import('../[id]/like')
type RouteFn = (ctx: unknown) => Promise<Response>
const signedIn = { user: { id: 'u1' }, session: { id: 's1' } }
const call = (
  handler: unknown,
  id: string,
  locals: unknown = signedIn,
  method = 'PUT'
) =>
  (handler as RouteFn)({
    request: new Request(`http://localhost:4321/api/music/${id}/like`, {
      method,
    }),
    params: { id },
    locals,
  })

beforeEach(() => {
  vi.clearAllMocks()
  enforceRateLimit.mockResolvedValue({ allowed: true, retryAfter: 0 })
  like.mockResolvedValue({ musicId: 42, liked: true, likeCount: 7 })
  unlike.mockResolvedValue({ musicId: 42, liked: false, likeCount: 6 })
})

describe('PUT /api/music/[id]/like', () => {
  it('likes as the signed-in user and answers the new state', async () => {
    const res = await call(PUT, '42')
    expect(res.status).toBe(200)
    expect(like).toHaveBeenCalledWith('u1', 42)
    expect((await res.json()).data).toEqual({
      musicId: 42,
      liked: true,
      likeCount: 7,
    })
    expect(res.headers.get('cache-control')).toBe('private, no-store')
  })

  it('answers 401 to an anonymous visitor and stores nothing', async () => {
    const res = await call(PUT, '42', {})
    expect(res.status).toBe(401)
    expect(like).not.toHaveBeenCalled()
  })

  it('answers 429 once the user spent the like budget', async () => {
    enforceRateLimit.mockResolvedValue({ allowed: false, retryAfter: 9 })
    const res = await call(PUT, '42')
    expect(res.status).toBe(429)
    expect(like).not.toHaveBeenCalled()
  })

  it('answers 404 for a missing track', async () => {
    like.mockRejectedValue(musicNotFound(42))
    expect((await call(PUT, '42')).status).toBe(404)
  })

  it('answers 400 for a malformed id', async () => {
    expect((await call(PUT, 'abc')).status).toBe(400)
  })
})

describe('DELETE /api/music/[id]/like', () => {
  it('removes the like and answers the new state', async () => {
    const res = await call(DELETE, '42', signedIn, 'DELETE')
    expect(res.status).toBe(200)
    expect(unlike).toHaveBeenCalledWith('u1', 42)
    expect((await res.json()).data.liked).toBe(false)
  })

  it('answers 401 to an anonymous visitor', async () => {
    expect((await call(DELETE, '42', {}, 'DELETE')).status).toBe(401)
  })
})
