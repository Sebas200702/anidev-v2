/**
 * Tests for {@link postProvider}.
 *
 * @module shared/__tests__/http/provider-post
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    PROVIDER_SERVICE_URL: 'http://scraper:3000/' as string | undefined,
    PROVIDER_SERVICE_SECRET: 's3cret' as string | undefined,
    PROVIDER_SERVICE_TIMEOUT_MS: undefined as number | undefined,
  },
}))
vi.mock('@config/env', () => envMock)

const { postProvider } = await import('@shared/http/provider-post')

const fetchMock = vi.fn()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  envMock.env.PROVIDER_SERVICE_URL = 'http://scraper:3000/'
  envMock.env.PROVIDER_SERVICE_SECRET = 's3cret'
  envMock.env.PROVIDER_SERVICE_TIMEOUT_MS = undefined
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchMock.mockReset()
})

describe('postProvider', () => {
  it('returns disabled without fetching when the URL is unset', async () => {
    envMock.env.PROVIDER_SERVICE_URL = undefined
    expect(await postProvider('/v1/x', {})).toEqual({ status: 'disabled' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts the JSON body to the trimmed URL with the Bearer secret', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ a: 1 }), { status: 200 })
    )
    const result = await postProvider('/v1/x', { id: 5 })
    expect(result).toEqual({ status: 'ok', data: { a: 1 } })
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('http://scraper:3000/v1/x')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify({ id: 5 }))
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer s3cret',
    })
  })

  it('omits Authorization when no secret is configured', async () => {
    envMock.env.PROVIDER_SERVICE_SECRET = undefined
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }))
    await postProvider('/v1/x', {})
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
  })

  it('uses the 12s default timeout and the configured override', async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout')
    fetchMock.mockImplementation(async () => new Response('{}'))
    await postProvider('/v1/x', {})
    expect(timeoutSpy).toHaveBeenLastCalledWith(12_000)
    envMock.env.PROVIDER_SERVICE_TIMEOUT_MS = 180_000
    await postProvider('/v1/x', {})
    expect(timeoutSpy).toHaveBeenLastCalledWith(180_000)
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('maps 404 to not-found', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 404 }))
    expect(await postProvider('/v1/x', {})).toEqual({ status: 'not-found' })
  })

  it('maps other non-ok statuses to failed with an http reason', async () => {
    fetchMock.mockResolvedValue(new Response('no', { status: 503 }))
    expect(await postProvider('/v1/x', {})).toEqual({
      status: 'failed',
      reason: 'http_503',
    })
  })

  it('maps timeouts to failed/timeout and never throws', async () => {
    fetchMock.mockRejectedValue(new DOMException('t', 'TimeoutError'))
    expect(await postProvider('/v1/x', {})).toEqual({
      status: 'failed',
      reason: 'timeout',
    })
  })

  it('maps network errors and unparsable bodies to failed/network', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'))
    expect(await postProvider('/v1/x', {})).toEqual({
      status: 'failed',
      reason: 'network',
    })
    fetchMock.mockResolvedValueOnce(new Response('not json', { status: 200 }))
    expect(await postProvider('/v1/x', {})).toEqual({
      status: 'failed',
      reason: 'network',
    })
  })
})
