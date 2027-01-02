/**
 * Route tests for `GET /api/stream/[...path]`.
 *
 * @module pages/api/stream/__tests__/stream-route
 * @remarks
 * Drives the real validation + error-envelope wrappers with a mocked service.
 * Asserts the route contract: validation errors, the spec'd status mapping for
 * the streaming codes (404 STREAM_NOT_CONFIGURED, 401 SIGNATURE_INVALID,
 * 503 STREAM_UPSTREAM_ERROR with Retry-After) and the raw-stream passthrough
 * for the happy path.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    LOG_LEVEL: 'silent',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
  },
}))

const { handleStreamRequest } = vi.hoisted(() => ({
  handleStreamRequest: vi.fn(),
}))
vi.mock('@streaming/services/streaming', () => ({
  streamingService: { handleStreamRequest },
}))

const { recordSourceFailure } = vi.hoisted(() => ({
  recordSourceFailure: vi.fn(async () => undefined),
}))
vi.mock('@streaming/services/source-health', () => ({ recordSourceFailure }))

const { GET: streamRoute, OPTIONS: optionsRoute } =
  await import('@/pages/api/stream/[...path]')

type RouteFn = (ctx: unknown) => Promise<Response>

const callRoute = (path = `42/1700086400/${'a'.repeat(64)}`, query = '') =>
  (streamRoute as RouteFn)({
    request: new Request(`http://localhost:4321/api/stream/${path}${query}`),
    params: { path },
  })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GET /api/stream/[...path]', () => {
  it('returns the raw stream response from the service', async () => {
    const stream = new Response('segment', { status: 206 })
    handleStreamRequest.mockResolvedValue(stream)

    const res = await callRoute()

    expect(res.status).toBe(206)
    expect(handleStreamRequest).toHaveBeenCalledWith(
      expect.any(Request),
      `42/1700086400/${'a'.repeat(64)}`,
      {}
    )
  })

  it('passes the picked quality and audio on', async () => {
    handleStreamRequest.mockResolvedValue(new Response('playlist'))

    await callRoute(undefined, '?height=720&audio=es-419')

    expect(handleStreamRequest.mock.calls[0]?.[2]).toEqual({
      height: 720,
      audio: 'es-419',
    })
  })

  it('returns 400 VALIDATION_ERROR for a malformed path', async () => {
    const res = await callRoute('')
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.code).toBe('VALIDATION_ERROR')
    expect(handleStreamRequest).not.toHaveBeenCalled()
  })

  it('answers 404 STREAM_NOT_CONFIGURED when streaming is not configured', async () => {
    const { streamNotConfigured } = await import('@streaming/errors')
    handleStreamRequest.mockRejectedValue(streamNotConfigured())

    const res = await callRoute()
    const body = await res.json()

    expect(res.status).toBe(404)
    expect(body.code).toBe('STREAM_NOT_CONFIGURED')
  })

  it('answers 401 SIGNATURE_INVALID for a bad or expired signature', async () => {
    const { streamSignatureInvalid } = await import('@streaming/errors')
    handleStreamRequest.mockRejectedValue(
      streamSignatureInvalid({ sourceId: '42' })
    )

    const res = await callRoute()
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.code).toBe('SIGNATURE_INVALID')
  })

  it('answers 503 STREAM_UPSTREAM_ERROR with Retry-After when the upstream fails', async () => {
    const { streamUpstreamError } = await import('@streaming/errors')
    handleStreamRequest.mockRejectedValue(streamUpstreamError())

    const res = await callRoute()
    const body = await res.json()

    expect(res.status).toBe(503)
    expect(body.code).toBe('STREAM_UPSTREAM_ERROR')
    expect(res.headers.get('retry-after')).toBe('30')
  })

  it('marks a refused manifest, but not one whose viewer left', async () => {
    const { streamUpstreamError } = await import('@streaming/errors')
    handleStreamRequest.mockRejectedValue(streamUpstreamError())
    const path = `42/1700086400/${'a'.repeat(64)}`
    const call = (signal?: AbortSignal) =>
      (streamRoute as RouteFn)({
        request: new Request(`http://localhost:4321/api/stream/${path}`, {
          signal,
        }),
        params: { path },
      })

    await call(AbortSignal.abort())
    expect(recordSourceFailure).not.toHaveBeenCalled()

    await call()
    expect(recordSourceFailure).toHaveBeenCalledWith('42')
  })

  it('answers 400 for the SSRF allow-list guard', async () => {
    const { streamHostNotAllowed } = await import('@streaming/errors')
    handleStreamRequest.mockRejectedValue(
      streamHostNotAllowed({ host: 'miruro.tv' })
    )

    const res = await callRoute()
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.code).toBe('STREAM_HOST_NOT_ALLOWED')
  })

  it('sends CORS headers on success and on error answers', async () => {
    handleStreamRequest.mockResolvedValue(new Response('seg', { status: 206 }))
    const ok = await callRoute()
    expect(ok.headers.get('access-control-allow-origin')).toBe('*')

    const bad = await callRoute('')
    expect(bad.status).toBe(400)
    expect(bad.headers.get('access-control-allow-origin')).toBe('*')
  })

  it('keeps error answers out of every shared cache', async () => {
    const { streamSignatureInvalid } = await import('@streaming/errors')
    handleStreamRequest.mockRejectedValue(
      streamSignatureInvalid({ sourceId: '42' })
    )
    const denied = await callRoute()
    expect(denied.status).toBe(401)
    expect(denied.headers.get('cache-control')).toBe('no-store')

    const malformed = await callRoute('')
    expect(malformed.status).toBe(400)
    expect(malformed.headers.get('cache-control')).toBe('no-store')
  })

  it('forces no-store on a non-200 answer even if the service set a header', async () => {
    handleStreamRequest.mockResolvedValue(
      new Response('seg', {
        status: 206,
        headers: { 'Cache-Control': 'public, max-age=86400' },
      })
    )
    const res = await callRoute()
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('leaves the public header of a 200 answer untouched', async () => {
    handleStreamRequest.mockResolvedValue(
      new Response('seg', {
        status: 200,
        headers: { 'Cache-Control': 'public, max-age=86400' },
      })
    )
    const res = await callRoute()
    expect(res.headers.get('cache-control')).toBe('public, max-age=86400')
  })

  it('answers the preflight with 204 and the allowed headers', () => {
    const res = (optionsRoute as (ctx: unknown) => Response)({})
    expect(res.status).toBe(204)
    expect(res.headers.get('access-control-allow-headers')).toBe('Range')
  })
})
