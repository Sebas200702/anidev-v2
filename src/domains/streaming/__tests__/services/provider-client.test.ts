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
const logMock = vi.hoisted(() => ({ warn: vi.fn() }))
vi.mock('@utils/logger-util', () => ({ logger: logMock }))

const { providerClient, resetProviderClientInFlight } = await import(
  '@streaming/services/provider-client'
)

const fetchMock = vi.fn()

beforeEach(() => {
  envMock.env.PROVIDER_SERVICE_URL = undefined
  envMock.env.PROVIDER_SERVICE_SECRET = undefined
  envMock.env.PROVIDER_SERVICE_TIMEOUT_MS = undefined
  fetchMock.mockReset()
  logMock.warn.mockReset()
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

    expect(resolved).toEqual({
      resolved: false,
      complete: true,
      sources: [],
      subtitles: [],
    })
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

    expect(resolved).toMatchObject({ resolved: true, complete: true })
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
      mode: 'first',
    })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('asks for the complete resolve when mode is all, without sharing a first-mode flight', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify({ resolved: true, complete: true }), {
          status: 200,
        })
    )
    const target = { malId: 3, episodeNumber: 4, episodeId: 34 }

    await Promise.all([
      providerClient.requestEpisodeResolve(target),
      providerClient.requestEpisodeResolve({ ...target, mode: 'all' }),
    ])

    const modes = fetchMock.mock.calls
      .map(([, init]) => JSON.parse(String((init as RequestInit).body)).mode)
      .sort()
    expect(modes).toEqual(['all', 'first'])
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
    expect(res1).toMatchObject({ resolved: true, complete: true })
    expect(res2).toMatchObject({ resolved: true, complete: true })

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
    ).toMatchObject({ resolved: true, complete: true })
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

      expect(resolved).toMatchObject({ resolved: true, complete: true })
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
    ).toMatchObject({ resolved: false, complete: true })

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ resolved: false }), { status: 200 })
    )
    expect(
      await providerClient.requestEpisodeResolve({
        malId: 1,
        episodeNumber: 1,
        episodeId: 10,
      })
    ).toMatchObject({ resolved: false, complete: true })

    fetchMock.mockRejectedValueOnce(new DOMException('Timeout', 'TimeoutError'))
    expect(
      await providerClient.requestEpisodeResolve({
        malId: 1,
        episodeNumber: 1,
        episodeId: 10,
      })
    ).toMatchObject({ resolved: false, complete: true })
  })

  it('parses complete=false from a first-mode answer', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ resolved: true, complete: false }), {
        status: 200,
      })
    )

    const result = await providerClient.requestEpisodeResolve({
      malId: 1,
      episodeNumber: 9,
      episodeId: 19,
    })

    expect(result).toMatchObject({ resolved: true, complete: false })
  })

  it('treats a missing complete flag (old scraper) as complete', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ resolved: true }), { status: 200 })
    )

    const result = await providerClient.requestEpisodeResolve({
      malId: 1,
      episodeNumber: 10,
      episodeId: 20,
    })

    expect(result).toMatchObject({ resolved: true, complete: true })
  })
})

describe('providerClient resolved sources', () => {
  const okResponse = (body: unknown) =>
    ({ ok: true, json: async () => body }) as unknown as Response

  const source = {
    provider: 'sun',
    serverName: 'S',
    audio: 'sub',
    format: 'hls',
    quality: null,
    src: 'sealed',
    headers: null,
    priority: 10,
    audioLanguage: 'ja',
    hardsubLanguage: null,
  }

  it('returns the sources and subtitles from the response', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'
    fetchMock.mockResolvedValue(
      okResponse({
        resolved: true,
        complete: true,
        sources: [source],
        subtitles: [{ language: 'es', src: 'https://s.example.com/a.vtt' }],
      })
    )
    const result = await providerClient.requestEpisodeResolve({
      malId: 1,
      episodeNumber: 1,
      episodeId: 10,
    })
    expect(result.sources).toEqual([source])
    expect(result.subtitles).toEqual([
      { language: 'es', src: 'https://s.example.com/a.vtt' },
    ])
  })

  it('drops malformed items without losing the valid ones', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'
    fetchMock.mockResolvedValue(
      okResponse({
        resolved: true,
        sources: [source, { provider: 'x' }, { ...source, audio: 'raw' }, 7],
        subtitles: 'nope',
      })
    )
    const result = await providerClient.requestEpisodeResolve({
      malId: 1,
      episodeNumber: 1,
      episodeId: 10,
    })
    expect(result.sources).toEqual([source])
    expect(result.subtitles).toEqual([])
  })

  it('treats a scraper that returns no sources as an empty list', async () => {
    envMock.env.PROVIDER_SERVICE_URL = 'https://provider.internal'
    fetchMock.mockResolvedValue(okResponse({ resolved: true }))
    const result = await providerClient.requestEpisodeResolve({
      malId: 1,
      episodeNumber: 1,
      episodeId: 10,
    })
    expect(result.sources).toEqual([])
  })
})

describe('providerClient.requestEpisodeResolve — failure logging', () => {
  const input = {
    malId: 7,
    episodeNumber: 3,
    episodeId: 10,
    mode: 'all' as const,
  }
  const warned = () => logMock.warn.mock.calls.map(([fields]) => fields)

  beforeEach(() => {
    envMock.env.PROVIDER_SERVICE_URL = 'http://scraper'
    envMock.env.PROVIDER_SERVICE_SECRET = 'top-secret'
  })

  it('warns with reason http_<status> on a non-2xx and still resolves', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 502 })
    const result = await providerClient.requestEpisodeResolve(input)

    expect(result.resolved).toBe(false)
    expect(warned()).toEqual([
      { malId: 7, episodeNumber: 3, mode: 'all', reason: 'http_502' },
    ])
  })

  it('warns with reason timeout when the request is aborted by the timeout', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'))
    const result = await providerClient.requestEpisodeResolve(input)

    expect(result.complete).toBe(true)
    expect(warned()).toEqual([
      { malId: 7, episodeNumber: 3, mode: 'all', reason: 'timeout' },
    ])
  })

  it('warns with reason network on any other fetch failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'))
    await providerClient.requestEpisodeResolve(input)

    expect(warned()).toEqual([
      { malId: 7, episodeNumber: 3, mode: 'all', reason: 'network' },
    ])
  })

  it('warns with reason empty on a 2xx with zero sources and complete: true', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ resolved: false, complete: true, sources: [] }),
    })
    await providerClient.requestEpisodeResolve(input)

    expect(warned()).toEqual([
      { malId: 7, episodeNumber: 3, mode: 'all', reason: 'empty' },
    ])
    expect(JSON.stringify(logMock.warn.mock.calls)).not.toContain('top-secret')
  })

  it('does not warn on an incomplete empty snapshot', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ resolved: false, complete: false, sources: [] }),
    })
    await providerClient.requestEpisodeResolve(input)

    expect(logMock.warn).not.toHaveBeenCalled()
  })
})
