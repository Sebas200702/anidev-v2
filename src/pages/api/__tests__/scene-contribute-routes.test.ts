/**
 * Route tests for `POST /api/scene/contribute/{session,batch}` (S29).
 *
 * @module pages/api/__tests__/scene-contribute-routes
 * @remarks
 * Services are mocked: these cover validation, status codes, `no-store` and
 * the envelope. `429` comes from the middleware buckets (see
 * `middleware/__tests__/rate-limit.test.ts`).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const m = vi.hoisted(() => ({ createSession: vi.fn(), submitBatch: vi.fn() }))
vi.mock('@search/services/scene-crowd/session', () => ({
  createSession: m.createSession,
}))
vi.mock('@search/services/scene-crowd/batch', () => ({
  submitBatch: m.submitBatch,
}))

const session = await import('@/pages/api/scene/contribute/session')
const batch = await import('@/pages/api/scene/contribute/batch')
const { SceneCrowdConflictError, SceneCrowdUnavailableError } = await import(
  '@search/services/scene-crowd/errors'
)
const { RateLimitedError } = await import('@shared/errors/rate-limited-error')
const { AuthError } = await import('@shared/errors/auth-error')
const { ErrorCodes } = await import('@shared/errors/codes')

const call = (route: unknown, path: string, body: unknown, ip = '1.2.3.4') =>
  (route as (ctx: unknown) => Promise<Response>)({
    request: new Request(`http://localhost:4321${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip },
      body: JSON.stringify(body),
    }),
    params: {},
    url: new URL(`http://localhost:4321${path}`),
    locals: {},
  })

const H = 'a'.repeat(16)
const sessionBody = {
  animeId: 1,
  episode: 1,
  sourceId: '1.sun.sub',
  durationMs: 60_000,
}
const batchBody = {
  token: 'x.y',
  startMs: 0,
  endMs: 1000,
  frames: [{ t: 0, p: H, d: H }],
}

beforeEach(() => vi.clearAllMocks())

describe('POST /api/scene/contribute/session', () => {
  it('200s with the session and no-store', async () => {
    const data = { token: null, wanted: [], fps: 3, expiresAt: null }
    m.createSession.mockResolvedValue(data)
    const res = await call(session.POST, '/api/scene/contribute/session', {
      ...sessionBody,
      device: 'coarse',
    })
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect((await res.json()).data).toEqual(data)
    expect(m.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ device: 'coarse' }),
      '1.2.3.4'
    )
  })
  it('400s on an invalid body', async () => {
    const res = await call(session.POST, '/api/scene/contribute/session', {
      animeId: 'x',
    })
    expect(res.status).toBe(400)
    expect(m.createSession).not.toHaveBeenCalled()
  })
})

describe('POST /api/scene/contribute/batch', () => {
  const path = '/api/scene/contribute/batch'
  it('202s with queued: true and no-store', async () => {
    m.submitBatch.mockResolvedValue(undefined)
    const res = await call(batch.POST, path, batchBody)
    expect(res.status).toBe(202)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect((await res.json()).data).toEqual({ queued: true })
  })
  it('400s on a rule-breaking body without calling the service', async () => {
    const dense = {
      ...batchBody,
      frames: [batchBody.frames[0], batchBody.frames[0]],
    }
    const res = await call(batch.POST, path, dense)
    expect(res.status).toBe(400)
    expect(m.submitBatch).not.toHaveBeenCalled()
  })
  it('413s when content-length is over 256 KiB', async () => {
    const res = await (
      batch.POST as unknown as (c: unknown) => Promise<Response>
    )({
      request: new Request(`http://localhost:4321${path}`, {
        method: 'POST',
        headers: { 'content-length': String(256 * 1024 + 1) },
        body: '{}',
      }),
    })
    expect(res.status).toBe(413)
    expect(m.submitBatch).not.toHaveBeenCalled()
  })
  it('413s a chunked body over 256 KiB without Content-Length', async () => {
    const chunk = new TextEncoder().encode('x'.repeat(100 * 1024))
    const body = new ReadableStream({
      start(controller) {
        for (let i = 0; i < 6; i++) controller.enqueue(chunk)
        controller.close()
      },
    })
    const request = new Request(`http://localhost:4321${path}`, {
      method: 'POST',
      body,
      duplex: 'half',
    } as RequestInit)
    expect(request.headers.get('content-length')).toBeNull()
    const res = await (
      batch.POST as unknown as (c: unknown) => Promise<Response>
    )({ request })
    expect(res.status).toBe(413)
    expect(m.submitBatch).not.toHaveBeenCalled()
  })
  it('400s on a body that is not JSON', async () => {
    const res = await (
      batch.POST as unknown as (c: unknown) => Promise<Response>
    )({
      request: new Request(`http://localhost:4321${path}`, {
        method: 'POST',
        body: 'nope',
      }),
    })
    expect(res.status).toBe(400)
  })
  it('429s when the service rate limits', async () => {
    m.submitBatch.mockRejectedValue(new RateLimitedError(30))
    const res = await call(batch.POST, path, batchBody)
    expect(res.status).toBe(429)
  })
  it('503s when the queue write failed', async () => {
    m.submitBatch.mockRejectedValue(new SceneCrowdUnavailableError('down'))
    const res = await call(batch.POST, path, batchBody)
    expect(res.status).toBe(503)
    expect(res.headers.get('cache-control')).toBe('no-store')
  })
  it('401s on an invalid token', async () => {
    m.submitBatch.mockRejectedValue(
      new AuthError(ErrorCodes.AUTH_INVALID_TOKEN, 'bad')
    )
    expect((await call(batch.POST, path, batchBody)).status).toBe(401)
  })
  it('409s on a conflict', async () => {
    m.submitBatch.mockRejectedValue(new SceneCrowdConflictError('used'))
    const res = await call(batch.POST, path, batchBody)
    expect(res.status).toBe(409)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect((await res.json()).code).toBe('SCENE_CROWD_CONFLICT')
  })
})
