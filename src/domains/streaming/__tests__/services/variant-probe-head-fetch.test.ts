/**
 * Unit tests for the HEAD transport of sibling probes.
 *
 * @module domains/streaming/__tests__/services/variant-probe-head-fetch
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))

const { pinnedFetch, assertSafeExternalUrlResolved } = vi.hoisted(() => ({
  pinnedFetch: vi.fn(),
  assertSafeExternalUrlResolved: vi.fn(),
}))
vi.mock('@streaming/services/upstream-fetch/pinned-fetch', () => ({
  pinnedFetch,
}))
vi.mock('@shared/utils/safe-external-url', () => ({
  assertSafeExternalUrlResolved,
}))

const { createHeadFetch } = await import('@streaming/services/variant-probe')

const URL_A = 'https://cdn.example/hls/1080/index.m3u8'
const ok = () =>
  new Response(null, {
    status: 200,
    headers: { 'content-type': 'application/vnd.apple.mpegurl' },
  })

beforeEach(() => {
  vi.clearAllMocks()
  assertSafeExternalUrlResolved.mockResolvedValue(undefined)
})
afterEach(() => {
  vi.useRealTimers()
})

describe('createHeadFetch', () => {
  it('sends a HEAD with the source headers and the user agent', async () => {
    pinnedFetch.mockResolvedValue(ok())
    const response = await createHeadFetch({ Referer: 'https://ref.example/' })(
      URL_A
    )
    expect(response.status).toBe(200)
    const [url, init] = pinnedFetch.mock.calls[0] ?? []
    expect(url).toBe(URL_A)
    expect(init).toMatchObject({ method: 'HEAD', redirect: 'manual' })
    expect(init.headers).toMatchObject({ Referer: 'https://ref.example/' })
    expect(init.headers['User-Agent']).toBeTruthy()
  })

  it('follows a redirect and validates every hop', async () => {
    pinnedFetch
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: 'https://edge.example/1080/index.m3u8' },
        })
      )
      .mockResolvedValueOnce(ok())
    const response = await createHeadFetch({})(URL_A)
    expect(response.status).toBe(200)
    expect(pinnedFetch).toHaveBeenCalledTimes(2)
    expect(assertSafeExternalUrlResolved).toHaveBeenCalledWith(
      'https://edge.example/1080/index.m3u8'
    )
  })

  it('rejects when a redirect hop is unsafe, without requesting it', async () => {
    pinnedFetch.mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { location: 'http://169.254.169.254/latest' },
      })
    )
    assertSafeExternalUrlResolved
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('unsafe hop'))
    await expect(createHeadFetch({})(URL_A)).rejects.toThrow('unsafe hop')
    expect(pinnedFetch).toHaveBeenCalledTimes(1)
  })

  it('times out when the request hangs', async () => {
    vi.useFakeTimers()
    pinnedFetch.mockReturnValue(new Promise(() => {}))
    const pending = createHeadFetch({})(URL_A)
    const settled = expect(pending).rejects.toBeDefined()
    await vi.advanceTimersByTimeAsync(3000)
    await settled
  })

  it('times out when DNS resolution hangs, before any request', async () => {
    vi.useFakeTimers()
    assertSafeExternalUrlResolved.mockReturnValue(new Promise(() => {}))
    const pending = createHeadFetch({})(URL_A)
    const settled = expect(pending).rejects.toBeDefined()
    await vi.advanceTimersByTimeAsync(3000)
    await settled
    expect(pinnedFetch).not.toHaveBeenCalled()
  })
})
