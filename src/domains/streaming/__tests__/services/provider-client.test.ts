/**
 * Unit tests for the on-demand provider resolve client.
 *
 * @module domains/streaming/__tests__/services/provider-client
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    PROVIDER_SERVICE_URL: undefined as string | undefined,
    PROVIDER_SERVICE_SECRET: undefined as string | undefined,
    PROVIDER_SERVICE_TIMEOUT_MS: undefined as number | undefined,
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const { providerClient, resetProviderClientInFlight } = await import(
  '../../services/provider-client'
)

const fetchMock = vi.fn()

beforeEach(() => {
  envMock.env.PROVIDER_SERVICE_URL = undefined
  envMock.env.PROVIDER_SERVICE_SECRET = undefined
  envMock.env.PROVIDER_SERVICE_TIMEOUT_MS = undefined
  fetchMock.mockReset()
  resetProviderClientInFlight()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('providerClient.requestEpisodeResolve', () => {
  it('returns false immediately without fetching when PROVIDER_SERVICE_URL is unset', async () => {
    const resolved = await providerClient.requestEpisodeResolve({
      malId: 1,
      episodeNumber: 1,
      episodeId: 10,
    })

    expect(resolved).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts to /v1/resolve with Bearer auth when configured and returns true on resolved=true', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal/'
    envMock.env.PROVIDER_SERVICE_SECRET = 'shared-secret-token'
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ resolved: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    )

    const resolved = await providerClient.requestEpisodeResolve({
      malId: 21,
      episodeNumber: 5,
      episodeId: 505,
      forceRefresh: true,
    })

    expect(resolved).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://provider.internal/v1/resolve')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer shared-secret-token',
    })
    expect(JSON.parse(String(init.body))).toEqual({
      malId: 21,
      episodeNumber: 5,
      episodeId: 505,
      forceRefresh: true,
    })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('omits Authorization header when PROVIDER_SERVICE_SECRET is unset', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ resolved: true }), { status: 200 })
    )

    await providerClient.requestEpisodeResolve({
      malId: 1,
      episodeNumber: 2,
      episodeId: 12,
    })

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
  })

  it('coalesces concurrent requests for the same episode via singleflight', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'
    let releaseFetch!: (res: Response) => void
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          releaseFetch = resolve
        })
    )

    const req1 = providerClient.requestEpisodeResolve({
      malId: 1,
      episodeNumber: 3,
      episodeId: 13,
    })
    const req2 = providerClient.requestEpisodeResolve({
      malId: 1,
      episodeNumber: 3,
      episodeId: 13,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)

    releaseFetch(
      new Response(JSON.stringify({ resolved: true }), { status: 200 })
    )

    const [res1, res2] = await Promise.all([req1, req2])
    expect(res1).toBe(true)
    expect(res2).toBe(true)

    // Subsequent call after completion triggers a fresh request
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ resolved: true }), { status: 200 })
    )
    expect(
      await providerClient.requestEpisodeResolve({
        malId: 1,
        episodeNumber: 3,
        episodeId: 13,
      })
    ).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('uses PROVIDER_SERVICE_TIMEOUT_MS when set instead of default timeout', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'
    envMock.env.PROVIDER_SERVICE_TIMEOUT_MS = 180_000
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout')
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ resolved: true }), { status: 200 })
    )

    try {
      const resolved = await providerClient.requestEpisodeResolve({
        malId: 1,
        episodeNumber: 4,
        episodeId: 14,
      })

      expect(resolved).toBe(true)
      expect(timeoutSpy).toHaveBeenCalledWith(180_000)
    } finally {
      timeoutSpy.mockRestore()
    }
  })

  it('returns false cleanly on non-2xx responses, resolved=false, or network/timeout errors', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'

    fetchMock.mockResolvedValueOnce(new Response('error', { status: 503 }))
    expect(
      await providerClient.requestEpisodeResolve({
        malId: 1,
        episodeNumber: 1,
        episodeId: 10,
      })
    ).toBe(false)

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ resolved: false }), { status: 200 })
    )
    expect(
      await providerClient.requestEpisodeResolve({
        malId: 1,
        episodeNumber: 1,
        episodeId: 10,
      })
    ).toBe(false)

    fetchMock.mockRejectedValueOnce(new DOMException('Timeout', 'TimeoutError'))
    expect(
      await providerClient.requestEpisodeResolve({
        malId: 1,
        episodeNumber: 1,
        episodeId: 10,
      })
    ).toBe(false)
  })
})
