/**
 * Route tests for `POST /api/stream/failures` and the proxy's failure marking.
 *
 * @module pages/api/stream/__tests__/failures-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
  },
}))

const { recordSourceFailure, recordReportedFailure, handleStreamRequest } =
  vi.hoisted(() => ({
    recordSourceFailure: vi.fn(),
    recordReportedFailure: vi.fn(),
    handleStreamRequest: vi.fn(),
  }))
vi.mock('@streaming/services/source-health', () => ({
  recordSourceFailure,
  recordReportedFailure,
}))
vi.mock('@streaming/services/streaming', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@streaming/services/streaming')>()),
  streamingService: { handleStreamRequest },
}))

const { POST } = await import('@/pages/api/stream/failures')
const { GET } = await import('@/pages/api/stream/[...path]')
const { signStreamSource } = await import('@streaming/signing')
const { mintFullStreamUrl } = await import(
  '@streaming/services/streaming/full-variant'
)
const { resolveRateLimit } = await import('@middleware/rate-limit')

type RouteFn = (ctx: unknown) => Promise<Response>

const nowSeconds = () => Math.floor(Date.now() / 1000)

const report = (body: unknown, ip = '1.2.3.4') =>
  (POST as RouteFn)({
    request: new Request('http://localhost:4321/api/stream/failures', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-real-ip': ip },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    params: {},
  })

const signed = (expiry = nowSeconds() + 3600) => ({
  sourceId: '9.sun.sub',
  expiry: String(expiry),
  hmac: signStreamSource('9.sun.sub', String(expiry)),
})

beforeEach(() => {
  vi.clearAllMocks()
  recordSourceFailure.mockResolvedValue(undefined)
  recordReportedFailure.mockResolvedValue(undefined)
})

describe('POST /api/stream/failures', () => {
  it('records the failure and answers 204 for a valid signature', async () => {
    const res = await report(signed())
    expect(res.status).toBe(204)
    expect(recordReportedFailure).toHaveBeenCalledExactlyOnceWith(
      '9.sun.sub',
      '1.2.3.4'
    )
  })

  it('accepts the edge-warm mp4 signature when the variant is full', async () => {
    const { path, expiry } = mintFullStreamUrl('9.sun.sub')
    const hmac = path.split('/')[5] ?? ''
    const res = await report({
      sourceId: '9.sun.sub',
      expiry,
      hmac,
      variant: 'full',
    })
    expect(res.status).toBe(204)
    expect(recordReportedFailure).toHaveBeenCalledOnce()
  })

  it('answers 403 for a full-variant hmac reported without the variant', async () => {
    const { path, expiry } = mintFullStreamUrl('9.sun.sub')
    const hmac = path.split('/')[5] ?? ''
    const res = await report({ sourceId: '9.sun.sub', expiry, hmac })
    expect(res.status).toBe(403)
    expect(recordReportedFailure).not.toHaveBeenCalled()
  })

  it('answers 403 for a tampered hmac, body status included', async () => {
    const res = await report({ ...signed(), hmac: 'b'.repeat(64) })
    expect(res.status).toBe(403)
    expect((await res.json()).status).toBe(403)
    expect(recordReportedFailure).not.toHaveBeenCalled()
  })

  it('answers 403 for a signature minted for another source', async () => {
    const res = await report({ ...signed(), sourceId: '9.bee.sub' })
    expect(res.status).toBe(403)
    expect(recordReportedFailure).not.toHaveBeenCalled()
  })

  it('answers 403 for an expired signature', async () => {
    const res = await report(signed(nowSeconds() - 10))
    expect(res.status).toBe(403)
    expect(recordReportedFailure).not.toHaveBeenCalled()
  })

  it.each([
    ['missing fields', {}],
    ['malformed ref', { ...signed(), sourceId: 'abc' }],
    ['bare numeric id', { ...signed(), sourceId: '113' }],
    ['extra fields', { ...signed(), episodeId: 9 }],
    ['malformed json', '{nope'],
  ])('answers 400 for %s', async (_name, body) => {
    const res = await report(body)
    expect(res.status).toBe(400)
    expect(recordReportedFailure).not.toHaveBeenCalled()
  })
})

describe('rate limit bucket', () => {
  it('gives failure reports their own 20/min bucket per IP', () => {
    expect(resolveRateLimit('/api/stream/failures', '1.2.3.4', 'POST')).toEqual(
      { keys: ['rl:stream-fail:1.2.3.4'], limit: 20 }
    )
  })
})

describe('proxy failure marking', () => {
  const path = `9.sun.sub/1700086400/${'a'.repeat(64)}`
  const callProxy = (p = path) =>
    (GET as RouteFn)({
      request: new Request(`http://localhost:4321/api/stream/${p}`),
      params: { path: p },
    })
  const upstreamError = () =>
    new InfraError(ErrorCodes.STREAM_UPSTREAM_ERROR, 'upstream')

  it('marks the source when the manifest fails after refresh-and-retry', async () => {
    handleStreamRequest.mockRejectedValue(upstreamError())
    const res = await callProxy()
    expect(res.status).toBe(503)
    expect(recordSourceFailure).toHaveBeenCalledExactlyOnceWith('9.sun.sub')
  })

  it('does not mark on success', async () => {
    handleStreamRequest.mockResolvedValue(new Response('ok', { status: 200 }))
    const res = await callProxy()
    expect(res.status).toBe(200)
    expect(recordSourceFailure).not.toHaveBeenCalled()
  })

  it('does not mark segment sub-requests', async () => {
    handleStreamRequest.mockRejectedValue(upstreamError())
    await callProxy(`${path}/seg/abc`)
    expect(recordSourceFailure).not.toHaveBeenCalled()
  })

  it('stays fail-open when the mark itself fails', async () => {
    handleStreamRequest.mockRejectedValue(upstreamError())
    recordSourceFailure.mockRejectedValue(new Error('down'))
    const res = await callProxy()
    expect(res.status).toBe(503)
  })
})
