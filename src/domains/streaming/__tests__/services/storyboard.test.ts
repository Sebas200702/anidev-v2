/**
 * Unit tests for the storyboard routes of the streaming service.
 *
 * @module domains/streaming/__tests__/services/storyboard
 * @remarks
 * Real crypto, signing, hosts and playlist units; the repository and the
 * upstream fetch are mocked, like the main streaming service test.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef',
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const getEpisodeSourceById = vi.fn()
const getEpisodeSourcesByEpisodeId = vi.fn()
const getEpisodeSubtitlesByEpisodeId = vi.fn()
vi.mock('@streaming/repositories/episode-source', () => ({
  episodeSourceRepository: {
    getEpisodeSourceById,
    getEpisodeSourcesByEpisodeId,
    getEpisodeSubtitlesByEpisodeId,
  },
}))
vi.mock('@streaming/repositories/episode-coordinates', () => ({
  episodeCoordinatesRepository: {
    getByEpisodeId: vi.fn().mockResolvedValue(undefined),
  },
}))
vi.mock('@streaming/cache/source-health', () => ({
  getFailureCounts: vi.fn().mockResolvedValue(new Map()),
  markSourceFailed: vi.fn(),
}))

const fetchUpstreamStream = vi.fn()
vi.mock('@streaming/services/upstream-fetch', () => ({ fetchUpstreamStream }))

const { streamingService } = await import('@streaming/services/streaming')
const { signStreamSource } = await import('@streaming/signing')
const { seal, unseal } = await import('@streaming/crypto')

const VTT_URL = 'https://subst.krussdomi.com/abc/preview.vtt'
const SPRITE_URL = 'https://subst.krussdomi.com/abc/preview-01.jpg'
const SOURCE = '9.hop.sub'

const subPath = (kind: 'sb' | 'sp', url: string, ttl = 3600): string => {
  const expiry = String(Math.floor(Date.now() / 1000) + ttl)
  return `${SOURCE}/${expiry}/${signStreamSource(SOURCE, expiry)}/${kind}/${seal(url)}`
}

const request = (path: string): Request =>
  new Request(`http://localhost:4321/api/stream/${path}`)

beforeEach(() => {
  fetchUpstreamStream.mockReset()
  getEpisodeSourceById.mockResolvedValue({
    id: SOURCE,
    src: seal('https://hls.krussdomi.com/master.m3u8'),
    provider: 'hop',
    headers: {
      Referer: 'https://krussdomi.com/',
      Origin: 'https://krussdomi.com',
    },
  })
})

describe('storyboard VTT request (sb)', () => {
  it('fetches directly with the source headers and serves the rewritten VTT', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response(
        'WEBVTT\n\n00:00:00.000 --> 00:00:05.000\npreview-01.jpg#xywh=0,0,320,180\n',
        { headers: { 'Content-Type': 'application/octet-stream' } }
      )
    )
    const path = subPath('sb', VTT_URL)
    const response = await streamingService.handleStreamRequest(
      request(path),
      path
    )

    expect(fetchUpstreamStream).toHaveBeenCalledWith(
      expect.objectContaining({
        url: VTT_URL,
        kind: 'sb',
        direct: true,
        headers: expect.objectContaining({ Referer: 'https://krussdomi.com/' }),
      })
    )
    expect(response.headers.get('content-type')).toBe('text/vtt; charset=utf-8')
    expect(response.headers.get('cache-control')).toMatch(
      /^public, max-age=\d+$/
    )
    const body = await response.text()
    expect(body).not.toContain('krussdomi')
    const line = body.split('\n').find((l) => l.includes('#xywh=')) ?? ''
    const [, , , , , , kind, blob] = line.split('#')[0]?.split('/') ?? []
    expect(kind).toBe('sp')
    expect(unseal(blob ?? '')).toBe(SPRITE_URL)
  })

  it('never caches the VTT past the signature it carries', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response(
        'WEBVTT\n\n00:00:00.000 --> 00:00:05.000\na.jpg#xywh=0,0,1,1\n'
      )
    )
    const path = subPath('sb', VTT_URL, 120)
    const response = await streamingService.handleStreamRequest(
      request(path),
      path
    )
    const maxAge = Number(
      /max-age=(\d+)/.exec(response.headers.get('cache-control') ?? '')?.[1]
    )
    expect(maxAge).toBeLessThanOrEqual(120)
  })

  it('fails with an upstream error when the body is not a storyboard', async () => {
    fetchUpstreamStream.mockResolvedValue(new Response('<html></html>'))
    const path = subPath('sb', VTT_URL)
    await expect(
      streamingService.handleStreamRequest(request(path), path)
    ).rejects.toMatchObject({ code: 'STREAM_UPSTREAM_ERROR' })
  })
})

describe('storyboard sprite request (sp)', () => {
  it('streams the image directly with a public cache header', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('jpegbytes', {
        headers: { 'Content-Type': 'image/jpeg', 'Content-Length': '9' },
      })
    )
    const path = subPath('sp', SPRITE_URL)
    const response = await streamingService.handleStreamRequest(
      request(path),
      path
    )
    expect(fetchUpstreamStream).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'sp', direct: true })
    )
    expect(response.headers.get('content-type')).toBe('image/jpeg')
    expect(response.headers.get('cache-control')).toBe('public, max-age=21600')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(await response.text()).toBe('jpegbytes')
  })

  it('refuses a sprite that upstream answers with a non-image type', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('<script>', { headers: { 'Content-Type': 'text/html' } })
    )
    const path = subPath('sp', SPRITE_URL)
    await expect(
      streamingService.handleStreamRequest(request(path), path)
    ).rejects.toMatchObject({ code: 'STREAM_UPSTREAM_ERROR' })
  })
})

describe('thumbnailsUrl on playback sources', () => {
  const row = (id: string, thumbnailsUrl?: string) => ({
    id,
    provider: 'hop',
    serverName: null,
    format: 'hls',
    quality: null,
    audio: 'sub',
    priority: 10,
    audioLanguage: 'ja',
    hardsubLanguage: null,
    src: seal('https://hls.krussdomi.com/master.m3u8'),
    ...(thumbnailsUrl ? { thumbnailsUrl } : {}),
  })

  beforeEach(() => {
    getEpisodeSubtitlesByEpisodeId.mockResolvedValue([])
  })

  it('mints a signed storyboard path when the source has one', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue([row('9.hop.sub', VTT_URL)])
    const playback = await streamingService.getEpisodePlayback(9)
    expect(playback.sub[0]?.thumbnailsUrl).toMatch(
      /^\/api\/stream\/9\.hop\.sub\/\d+\/[0-9a-f]{64}\/sb\/[A-Za-z0-9_-]+$/
    )
    expect(playback.sub[0]?.thumbnailsUrl).not.toContain('krussdomi')
  })

  it('omits the field for sources without a storyboard or with an unsafe host', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue([
      row('9.hop.sub'),
      row('9.bee.sub', 'http://127.0.0.1/preview.vtt'),
    ])
    const playback = await streamingService.getEpisodePlayback(9)
    expect(playback.sub.every((s) => !('thumbnailsUrl' in s))).toBe(true)
  })
})

describe('skipTimes on playback sources', () => {
  it('passes them through with their source, omitted elsewhere', async () => {
    const skipTimes = [{ kind: 'Opening', startSeconds: 100, endSeconds: 190 }]
    const row = (id: string) => ({
      id,
      provider: 'hop',
      serverName: null,
      format: 'hls',
      quality: null,
      audio: 'sub',
      priority: 10,
      audioLanguage: 'ja',
      hardsubLanguage: null,
      src: seal('https://hls.krussdomi.com/master.m3u8'),
    })
    getEpisodeSubtitlesByEpisodeId.mockResolvedValue([])
    getEpisodeSourcesByEpisodeId.mockResolvedValue([
      { ...row('9.hop.sub'), skipTimes },
      row('9.bee.sub'),
    ])
    const playback = await streamingService.getEpisodePlayback(9)
    const [first, second] = ['9.hop.sub', '9.bee.sub'].map((id) =>
      playback.sub.find((source) => source.id === id)
    )
    expect(first?.skipTimes).toEqual(skipTimes)
    expect(second && 'skipTimes' in second).toBe(false)
  })
})
