/**
 * Route tests for `POST /api/music/[id]/play`.
 *
 * @module pages/api/music/__tests__/music-play-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { musicNotFound } from '@music/errors'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const { record, enforceRateLimit } = vi.hoisted(() => ({
  record: vi.fn(),
  enforceRateLimit: vi.fn(),
}))
vi.mock('@music/services/music-play', () => ({
  musicPlayService: { record },
}))
vi.mock('@middleware/rate-limit', () => ({
  enforceRateLimit,
  getClientIp: () => '1.2.3.4',
}))

const { POST } = await import('@/pages/api/music/[id]/play')
type RouteFn = (ctx: unknown) => Promise<Response>
const call = (id: string, locals: unknown = {}, body?: unknown) =>
  (POST as RouteFn)({
    request: new Request(`http://localhost:4321/api/music/${id}/play`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    params: { id },
    locals,
  })

beforeEach(() => {
  vi.clearAllMocks()
  enforceRateLimit.mockResolvedValue({ allowed: true, retryAfter: 0 })
  record.mockResolvedValue(undefined)
})

describe('POST /api/music/[id]/play', () => {
  it('records the play and answers 204', async () => {
    const res = await call('42')
    expect(res.status).toBe(204)
    expect(record).toHaveBeenCalledWith({
      musicId: 42,
      userId: null,
      ip: '1.2.3.4',
      source: 'full',
    })
  })

  it('attaches the signed-in user and the preview source', async () => {
    const res = await call('42', { user: { id: 'u1' } }, { source: 'preview' })
    expect(res.status).toBe(204)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1', source: 'preview' })
    )
  })

  it('records an anonymous play without a session', async () => {
    await call('7', { user: undefined })
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ userId: null, musicId: 7 })
    )
  })

  it('maps a missing track to 404 MUSIC_NOT_FOUND', async () => {
    record.mockRejectedValue(musicNotFound(42))
    const res = await call('42')
    expect(res.status).toBe(404)
    expect((await res.json()).code).toBe('MUSIC_NOT_FOUND')
  })

  it('answers 429 and records nothing when rate limited', async () => {
    enforceRateLimit.mockResolvedValue({ allowed: false, retryAfter: 17 })
    const res = await call('42', { user: { id: 'u1' } })
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('17')
    expect(record).not.toHaveBeenCalled()
  })

  it('rate limits per IP and per user', async () => {
    await call('42', { user: { id: 'u1' } })
    expect(enforceRateLimit).toHaveBeenCalledWith(
      ['rl:play:ip:1.2.3.4', 'rl:play:user:u1'],
      expect.any(Number)
    )
  })

  it('rejects a non-numeric id with 400', async () => {
    const res = await call('abc')
    expect(res.status).toBe(400)
    expect(record).not.toHaveBeenCalled()
  })
})
