/**
 * Serve behaviour of the `full` mp4 variant through the streaming service.
 *
 * @module domains/streaming/__tests__/services/streaming-full-variant
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef',
  },
}))

const getEpisodeSourceById = vi.fn()
vi.mock('@streaming/repositories/episode-source', () => ({
  episodeSourceRepository: { getEpisodeSourceById },
}))
vi.mock('@streaming/repositories/episode-coordinates', () => ({
  episodeCoordinatesRepository: { getByEpisodeId: vi.fn() },
}))
vi.mock('@streaming/cache/source-health', () => ({
  getFailureCounts: vi.fn(),
  markSourceFailed: vi.fn(),
}))
vi.mock('@streaming/services/edge-warm', () => ({
  edgeWarmService: { isWarm: vi.fn(), startWarm: vi.fn() },
}))
const fetchUpstreamStream = vi.fn()
vi.mock('@streaming/services/upstream-fetch', () => ({ fetchUpstreamStream }))
vi.mock('@streaming/services/variant-probe', () => ({
  normalizePlaylistQuality: vi.fn(),
  createHeadFetch: vi.fn(() => vi.fn()),
}))

const { streamingService, parseStreamPath } = await import(
  '@streaming/services/streaming'
)
const { mintFullStreamUrl } = await import(
  '@streaming/services/streaming/full-variant'
)
const { signStreamSource } = await import('@streaming/signing')
const { seal } = await import('@streaming/crypto')
const { STREAM_MEDIA_CACHE_CONTROL, STREAM_NO_STORE_CACHE_CONTROL } =
  await import('@streaming/constants')

const SOURCE_ID = '9.sun.sub'
const fullPath = () =>
  mintFullStreamUrl(SOURCE_ID).path.split('/api/stream/')[1]

const request = (path: string, range?: string) =>
  new Request(`http://localhost:4321/api/stream/${path}`, {
    headers: range ? { Range: range } : {},
  })

beforeEach(() => {
  fetchUpstreamStream.mockReset()
  getEpisodeSourceById.mockReset()
  getEpisodeSourceById.mockResolvedValue({
    id: SOURCE_ID,
    src: seal('https://echomeadow.glowmoon.top/m/episode.mp4'),
    headers: null,
  })
})

describe('parseStreamPath full variant', () => {
  it('parses the four-segment /full shape and flags the variant', () => {
    expect(parseStreamPath(fullPath())).toMatchObject({
      sourceId: SOURCE_ID,
      kind: null,
      blob: null,
      variant: 'full',
    })
  })

  it('rejects any other fourth segment', () => {
    const [id, exp, hmac] = fullPath().split('/')
    expect(() => parseStreamPath(`${id}/${exp}/${hmac}/other`)).toThrow()
  })
})

describe('GET full variant', () => {
  it('ignores the client Range and is public only on an upstream 200', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('video', {
        status: 200,
        headers: { 'Content-Type': 'video/mp4', 'Content-Length': '5' },
      })
    )
    const path = fullPath()
    const response = await streamingService.handleStreamRequest(
      request(path, 'bytes=100-200'),
      path
    )
    expect(fetchUpstreamStream).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'seg', range: undefined })
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(
      STREAM_MEDIA_CACHE_CONTROL
    )
  })

  it('is never public when upstream answers 206', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('vid', {
        status: 206,
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Range': 'bytes 0-2/5',
        },
      })
    )
    const path = fullPath()
    const response = await streamingService.handleStreamRequest(
      request(path),
      path
    )
    expect(response.headers.get('cache-control')).toBe(
      STREAM_NO_STORE_CACHE_CONTROL
    )
  })

  it('rejects a direct hmac on the full path with SIGNATURE_INVALID', async () => {
    const [id, exp] = fullPath().split('/')
    const path = `${id}/${exp}/${signStreamSource(id, exp)}/full`
    await expect(
      streamingService.handleStreamRequest(request(path), path)
    ).rejects.toMatchObject({ code: 'SIGNATURE_INVALID' })
    expect(fetchUpstreamStream).not.toHaveBeenCalled()
  })

  it('rejects a full hmac on the direct path', async () => {
    const [id, exp, hmac] = fullPath().split('/')
    const path = `${id}/${exp}/${hmac}`
    await expect(
      streamingService.handleStreamRequest(request(path), path)
    ).rejects.toMatchObject({ code: 'SIGNATURE_INVALID' })
  })

  it('does not serve a playlist source as full', async () => {
    getEpisodeSourceById.mockResolvedValue({
      id: SOURCE_ID,
      src: seal('https://echomeadow.glowmoon.top/m/master.m3u8'),
      headers: null,
    })
    const path = fullPath()
    await expect(
      streamingService.handleStreamRequest(request(path), path)
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    expect(fetchUpstreamStream).not.toHaveBeenCalled()
  })

  it('keeps the direct mp4 URL forwarding Range and shape unchanged', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('vid', {
        status: 206,
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Range': 'bytes 0-2/5',
        },
      })
    )
    const exp = String(Math.floor(Date.now() / 1000) + 3600)
    const path = `${SOURCE_ID}/${exp}/${signStreamSource(SOURCE_ID, exp)}`
    const response = await streamingService.handleStreamRequest(
      request(path, 'bytes=0-2'),
      path
    )
    expect(fetchUpstreamStream).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'seg', range: 'bytes=0-2' })
    )
    expect(response.status).toBe(206)
    expect(response.headers.get('content-range')).toBe('bytes 0-2/5')
    expect(response.headers.get('cache-control')).toBe(
      STREAM_NO_STORE_CACHE_CONTROL
    )
  })
})
