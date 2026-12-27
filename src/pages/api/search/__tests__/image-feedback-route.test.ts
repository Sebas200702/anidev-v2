/**
 * Route tests for `POST /api/search/image/feedback` (S14).
 *
 * @module pages/api/search/__tests__/image-feedback-route
 */
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'http://localhost:4321',
  },
}))

const { submitFeedback } = vi.hoisted(() => ({ submitFeedback: vi.fn() }))
vi.mock('@search/services/image-search/feedback', () => ({ submitFeedback }))
const { evalMock } = vi.hoisted(() => ({ evalMock: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis: { eval: evalMock } }))

const { POST } = await import('@/pages/api/search/image/feedback')
const { resolveRateLimit, IMAGE_FEEDBACK_RATE_LIMIT } = await import(
  '@middleware/rate-limit'
)

const call = (body: unknown, locals: unknown = { user: { id: 'u1' } }) =>
  (POST as (ctx: unknown) => Promise<Response>)({
    request: new Request('http://localhost/api/search/image/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    params: {},
    locals,
  })

describe('POST /api/search/image/feedback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    evalMock.mockResolvedValue([1, 3600])
    submitFeedback.mockResolvedValue({ verdict: 'confirm', pending: false })
  })

  it('answers 401 without a session and never reaches the service', async () => {
    const res = await call({ token: 't', verdict: 'confirm' }, { user: null })
    expect(res.status).toBe(401)
    expect((await res.json()).code).toBe('AUTH_REQUIRED')
    expect(submitFeedback).not.toHaveBeenCalled()
  })

  it('records a verdict for the signed-in user', async () => {
    const res = await call({ token: 'tok', verdict: 'confirm' })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      data: { verdict: 'confirm', pending: false },
      status: 200,
    })
    expect(submitFeedback).toHaveBeenCalledWith({
      token: 'tok',
      verdict: 'confirm',
      userId: 'u1',
    })
  })

  it('passes the corrected malId and reports a pending correction', async () => {
    submitFeedback.mockResolvedValue({ verdict: 'correct', pending: true })
    const res = await call({ token: 'tok', verdict: 'correct', malId: 42 })
    expect(res.status).toBe(200)
    expect((await res.json()).data).toEqual({
      verdict: 'correct',
      pending: true,
    })
    expect(submitFeedback).toHaveBeenCalledWith({
      token: 'tok',
      verdict: 'correct',
      malId: 42,
      userId: 'u1',
    })
  })

  it.each([
    ['correct without malId', { token: 't', verdict: 'correct' }],
    ['an unknown verdict', { token: 't', verdict: 'maybe' }],
    ['a missing token', { verdict: 'confirm' }],
    ['unknown fields', { token: 't', verdict: 'confirm', extra: 1 }],
  ])('answers 400 for %s', async (_label, body) => {
    const res = await call(body)
    expect(res.status).toBe(400)
    expect(submitFeedback).not.toHaveBeenCalled()
  })

  it('answers 400 for a malId beyond the integer column', async () => {
    const res = await call({
      token: 't',
      verdict: 'correct',
      malId: 99999999999,
    })
    expect(res.status).toBe(400)
    expect(submitFeedback).not.toHaveBeenCalled()
  })

  it('limits feedback writes per user per hour', async () => {
    await call({ token: 't', verdict: 'confirm' })
    expect(evalMock).toHaveBeenCalledWith(
      expect.any(String),
      1,
      'rl:image-feedback:user:u1',
      3600
    )
    evalMock.mockResolvedValue([31, 1800])
    const res = await call({ token: 't', verdict: 'confirm' })
    expect(res.status).toBe(429)
    expect((await res.json()).code).toBe('RATE_LIMITED')
    expect(submitFeedback).toHaveBeenCalledTimes(1)
  })

  it('maps a missing or expired token to 404', async () => {
    submitFeedback.mockRejectedValue(
      new DomainError(ErrorCodes.MEDIA_NOT_FOUND, 'expired')
    )
    const res = await call({ token: 't', verdict: 'confirm' })
    expect(res.status).toBe(404)
  })

  it('maps a missing or adult corrected anime to 404', async () => {
    submitFeedback.mockRejectedValue(
      new DomainError(ErrorCodes.ANIME_NOT_FOUND, 'nope')
    )
    const res = await call({ token: 't', verdict: 'correct', malId: 9 })
    expect(res.status).toBe(404)
  })
})

describe('feedback rate-limit bucket', () => {
  it('has its own per-IP bucket, with or without a trailing slash', () => {
    for (const path of [
      '/api/search/image/feedback',
      '/api/search/image/feedback/',
    ]) {
      expect(resolveRateLimit(path, '1.2.3.4', 'POST')).toEqual({
        keys: ['rl:image-feedback:1.2.3.4'],
        limit: IMAGE_FEEDBACK_RATE_LIMIT,
      })
    }
    expect(IMAGE_FEEDBACK_RATE_LIMIT).toBe(20)
  })

  it('keeps the image search itself on a bucket of its own', () => {
    expect(resolveRateLimit('/api/search/image', '1.2.3.4', 'POST')).toEqual({
      keys: ['rl:image-search:1.2.3.4'],
      limit: 10,
    })
  })
})
