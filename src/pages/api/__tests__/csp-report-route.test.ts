/**
 * Route tests for `POST /api/csp-report`.
 *
 * @module pages/api/__tests__/csp-report-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { info } = vi.hoisted(() => ({ info: vi.fn() }))
vi.mock('@utils/logger-util', () => ({
  logger: { info, warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

const { POST } = await import('@/pages/api/csp-report')
const { isPublicRoute } = await import('@config/public-routes')

type RouteFn = (ctx: unknown) => Promise<Response>

const send = (body: BodyInit, contentType = 'application/csp-report') =>
  (POST as RouteFn)({
    request: new Request('http://localhost:4321/api/csp-report', {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body,
    }),
    params: {},
  })

const legacy = {
  'csp-report': {
    'document-uri': 'https://anidev.app/anime/1?token=secret',
    'violated-directive': 'script-src-elem',
    'effective-directive': 'script-src-elem',
    'blocked-uri': 'inline',
    'script-sample': 'window.x = 1',
    'original-policy': "default-src 'self'",
    extra: 'ignored',
  },
}
const reportingApi = [
  {
    type: 'csp-violation',
    url: 'https://anidev.app/anime/1?token=secret',
    body: {
      documentURL: 'https://anidev.app/anime/1?token=secret',
      effectiveDirective: 'script-src-elem',
      blockedURL: 'inline',
      sample: 'window.x = 1',
      disposition: 'report',
      extra: 'ignored',
    },
  },
]

beforeEach(() => vi.clearAllMocks())

describe('POST /api/csp-report', () => {
  it('accepts the legacy application/csp-report format', async () => {
    const res = await send(JSON.stringify(legacy))
    expect(res.status).toBe(204)
    expect(await res.text()).toBe('')
    expect(info).toHaveBeenCalledOnce()
    expect(info.mock.calls[0][0]).toEqual({
      csp: {
        directive: 'script-src-elem',
        blockedUri: 'inline',
        documentPath: '/anime/1',
        sample: 'window.x = 1',
      },
    })
  })

  it('accepts the application/reports+json format', async () => {
    const res = await send(
      JSON.stringify(reportingApi),
      'application/reports+json'
    )
    expect(res.status).toBe(204)
    expect(info).toHaveBeenCalledOnce()
    expect(info.mock.calls[0][0]).toEqual({
      csp: {
        directive: 'script-src-elem',
        blockedUri: 'inline',
        documentPath: '/anime/1',
        sample: 'window.x = 1',
      },
    })
  })

  it('never logs the query string of the document', async () => {
    await send(JSON.stringify(legacy))
    expect(JSON.stringify(info.mock.calls)).not.toContain('secret')
  })

  it('keeps log fields short', async () => {
    const long = 'x'.repeat(5000)
    await send(
      JSON.stringify({
        'csp-report': {
          ...legacy['csp-report'],
          'blocked-uri': long,
          'script-sample': long,
        },
      })
    )
    const { csp } = info.mock.calls[0][0] as {
      csp: { blockedUri: string; sample: string }
    }
    expect(csp.blockedUri.length).toBeLessThanOrEqual(200)
    expect(csp.sample.length).toBeLessThanOrEqual(200)
  })

  it('answers 413 over 16 KiB', async () => {
    const res = await send(
      JSON.stringify({ 'csp-report': { 'blocked-uri': 'x'.repeat(17 * 1024) } })
    )
    expect(res.status).toBe(413)
    expect(info).not.toHaveBeenCalled()
  })

  it('answers 413 when Content-Length already declares too much', async () => {
    const res = await (POST as RouteFn)({
      request: new Request('http://localhost:4321/api/csp-report', {
        method: 'POST',
        headers: { 'content-length': String(17 * 1024) },
        body: '{}',
      }),
      params: {},
    })
    expect(res.status).toBe(413)
  })

  it.each([
    ['not json', '{nope'],
    ['empty body', ''],
    ['an unrelated object', JSON.stringify({ hello: 'world' })],
    [
      'an array without a csp-violation',
      JSON.stringify([{ type: 'deprecation' }]),
    ],
    ['a report without directive', JSON.stringify({ 'csp-report': {} })],
  ])('answers 400 for %s', async (_name, body) => {
    const res = await send(body)
    expect(res.status).toBe(400)
    expect(info).not.toHaveBeenCalled()
  })

  it('is public so anonymous visitors can report', () => {
    expect(isPublicRoute('/api/csp-report')).toBe(true)
  })
})
