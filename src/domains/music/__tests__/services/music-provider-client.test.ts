/**
 * Tests for {@link musicProviderClient}.
 *
 * @module domains/music/__tests__/services/music-provider-client
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    PROVIDER_SERVICE_URL: 'http://scraper:3000/' as string | undefined,
    PROVIDER_SERVICE_SECRET: 's3cret',
    PROVIDER_SERVICE_TIMEOUT_MS: undefined,
  },
}))
vi.mock('@config/env', () => envMock)

const { musicProviderClient } = await import(
  '@music/services/music-provider-client'
)

const fetchMock = vi.fn()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  envMock.env.PROVIDER_SERVICE_URL = 'http://scraper:3000/'
})
afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('musicProviderClient.post', () => {
  it('posts the music id with the Bearer secret', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ sources: [] }), { status: 200 })
    )
    const result = await musicProviderClient.post('/v1/resolve-music', 5)
    expect(result).toEqual({ status: 'ok', data: { sources: [] } })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://scraper:3000/v1/resolve-music')
    expect(init.headers.Authorization).toBe('Bearer s3cret')
    expect(init.body).toBe('{"musicId":5}')
  })

  it('maps 404, other statuses, network errors and a missing url', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 404 }))
    expect(await musicProviderClient.post('/p', 1)).toEqual({
      status: 'not-found',
    })
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 500 }))
    expect(await musicProviderClient.post('/p', 1)).toEqual({
      status: 'failed',
    })
    fetchMock.mockRejectedValueOnce(new Error('boom'))
    expect(await musicProviderClient.post('/p', 1)).toEqual({
      status: 'failed',
    })
    envMock.env.PROVIDER_SERVICE_URL = undefined
    expect(await musicProviderClient.post('/p', 1)).toEqual({
      status: 'disabled',
    })
  })
})
