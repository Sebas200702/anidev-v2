/**
 * Tests for the media proxy route (`GET /media/[...path]`).
 *
 * @module pages/media/__tests__/media-route
 * @remarks
 * The route container delegates to {@link module:media/services/media-service}; this
 * spec mocks that facade to exercise the route's branching and error handling in
 * isolation. `src/config/env.ts` validates eagerly at import, so it is mocked (the
 * runner does not load `.env`). A malformed semantic path must surface as a client
 * error (400), never as an `InfraError` 503.
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'

const mediaServiceMock = vi.hoisted(() => ({
  parsePath: vi.fn(),
  resolveMedia: vi.fn(),
  optimizeMedia: vi.fn(),
  fetchRawMedia: vi.fn(),
  fetchImageBuffer: vi.fn(),
}))

vi.mock('@media/services/media', () => ({
  mediaService: mediaServiceMock,
}))

// Expected failures (bad path, throttled/down upstream) are logged at error
// level by the shared handler: capture them instead of printing to stderr.
const loggerMock = vi.hoisted(() => ({
  error: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
  debug: vi.fn(),
}))
vi.mock('@utils/logger-util', () => ({ logger: loggerMock }))

const edge = vi.hoisted(() => ({ isWarm: vi.fn(), startWarm: vi.fn() }))
vi.mock('@streaming/services/edge-warm', () => ({ edgeWarmService: edge }))

// The miss budget runs before the handler: keep it under the limit, offline.
vi.mock('@lib/cache/client', () => ({
  redis: { eval: vi.fn().mockResolvedValue([1, 60]) },
}))

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'production',
    APP_BASE_URL: 'http://localhost:4321',
    LOG_LEVEL: 'info',
    SENTRY_DSN: undefined,
  },
}))

import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { UpstreamThrottledError } from '@media/errors'
import { GET } from '@/pages/media/[...path]'

vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: () => Promise.resolve({ hash: 'sig', tags: [] }),
  toAssetETag: (key: string) => `"${key}"`,
}))

const createContext = (path: string, headers?: Record<string, string>) =>
  ({
    request: new Request(`http://localhost:4321/media/${path}`, {
      headers,
    }),
    params: { path },
  }) as unknown as Parameters<typeof GET>[0]

const streamResult = (mimeType: string, status = 200) => ({
  stream: new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2, 3]))
      controller.close()
    },
  }),
  mimeType,
  status,
  contentRange: null,
  contentLength: null,
  src: 'https://cdn/song.mp3',
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GET /media/[...path]', () => {
  it('responds 400 for a malformed path instead of calling the optimization pipeline', async () => {
    mediaServiceMock.parsePath.mockReturnValue(null)

    const response = await GET(createContext('anime/abc/poster'))

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toMatchObject({
      data: null,
      status: 400,
      error: 'Invalid media path',
    })
    expect(mediaServiceMock.optimizeMedia).not.toHaveBeenCalled()
    expect(mediaServiceMock.fetchRawMedia).not.toHaveBeenCalled()
  })

  it('streams raw media with hardening headers on 200', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'music',
      entityId: 1,
      mediaType: 'audio',
      mediaSize: 'default',
    })
    mediaServiceMock.fetchRawMedia.mockResolvedValue(streamResult('audio/mpeg'))

    const response = await GET(createContext('music/1/audio/default'))

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('audio/mpeg')
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(response.headers.get('Accept-Ranges')).toBe('bytes')
    expect(mediaServiceMock.fetchRawMedia).toHaveBeenCalledWith(
      expect.objectContaining({ entityId: 1 }),
      expect.objectContaining({ range: undefined })
    )
  })

  it('forwards Range and replies 206 with Content-Range', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'music',
      entityId: 1,
      mediaType: 'audio',
      mediaSize: 'default',
    })
    mediaServiceMock.fetchRawMedia.mockResolvedValue({
      ...streamResult('audio/mpeg', 206),
      contentRange: 'bytes 0-2/1000',
      contentLength: '3',
    })

    const response = await GET(
      createContext('music/1/audio/default', { range: 'bytes=0-2' })
    )

    expect(response.status).toBe(206)
    expect(response.headers.get('Content-Range')).toBe('bytes 0-2/1000')
    expect(response.headers.get('Accept-Ranges')).toBe('bytes')
    expect(mediaServiceMock.fetchRawMedia).toHaveBeenCalledWith(
      expect.objectContaining({ entityId: 1 }),
      expect.objectContaining({ range: 'bytes=0-2' })
    )
  })

  it('responds 200 with optimized image bytes for a valid non-raw path', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'anime',
      entityId: 5114,
      mediaType: 'poster',
      mediaSize: 'large',
    })
    mediaServiceMock.optimizeMedia.mockResolvedValue({
      buffer: new Uint8Array([1, 2, 3]),
      mimeType: 'image/webp',
    })

    const response = await GET(createContext('anime/5114/poster/large'))

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/webp')
    expect(response.headers.get('Cache-Control')).toBe(
      'public, max-age=3600, s-maxage=21600, stale-while-revalidate=604800'
    )
    expect(response.headers.get('Vary')).toBeNull()
    expect(mediaServiceMock.optimizeMedia).toHaveBeenCalledWith(
      expect.objectContaining({ entityId: 5114 }),
      expect.any(Object),
      expect.objectContaining({ onCacheMiss: expect.any(Function) })
    )
  })

  it('serves WebP even when Accept includes image/avif, without Vary', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'anime',
      entityId: 5114,
      mediaType: 'poster',
      mediaSize: 'large',
    })
    const slab = Buffer.from('xxWEBPDATAyy')
    mediaServiceMock.optimizeMedia.mockResolvedValue({
      buffer: slab.subarray(2, 10),
      mimeType: 'image/webp',
    })

    const response = await GET(
      createContext('anime/5114/poster/large', {
        accept: 'image/avif,image/webp,image/apng,*/*;q=0.8',
      })
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/webp')
    expect(response.headers.get('Vary')).toBeNull()
    expect(await response.text()).toBe('WEBPDATA')
    expect(mediaServiceMock.optimizeMedia).toHaveBeenCalledWith(
      expect.objectContaining({ entityId: 5114 }),
      expect.not.objectContaining({ format: expect.anything() }),
      expect.objectContaining({ onCacheMiss: expect.any(Function) })
    )
  })

  it('serves placeholders with a short, non-immutable Cache-Control', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'anime',
      entityId: 1,
      mediaType: 'poster',
      mediaSize: 'large',
    })
    mediaServiceMock.optimizeMedia.mockResolvedValue({
      buffer: new Uint8Array([1]),
      mimeType: 'image/webp',
      isPlaceholder: true,
    })

    const response = await GET(createContext('anime/1/poster/large'))

    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300')
    expect(response.headers.get('Cache-Control')).not.toContain('immutable')
  })

  it('serves degraded (unoptimized) images with no-store', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'anime',
      entityId: 1,
      mediaType: 'poster',
      mediaSize: 'large',
    })
    mediaServiceMock.optimizeMedia.mockResolvedValue({
      buffer: new Uint8Array([1]),
      mimeType: 'image/jpeg',
      isDegraded: true,
    })

    const response = await GET(createContext('anime/1/poster/large'))

    expect(response.headers.get('Content-Type')).toBe('image/jpeg')
    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })

  it('serves episode thumbnails through the image pipeline, not the stream proxy', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'episode',
      entityId: 10,
      mediaType: 'thumbnail',
    })
    mediaServiceMock.optimizeMedia.mockResolvedValue({
      buffer: new Uint8Array([1, 2, 3]),
      mimeType: 'image/webp',
    })

    const response = await GET(createContext('episode/10/thumbnail'))

    expect(response.status).toBe(200)
    expect(mediaServiceMock.optimizeMedia).toHaveBeenCalled()
    expect(mediaServiceMock.fetchRawMedia).not.toHaveBeenCalled()
  })

  it('passes the client abort signal to the raw media fetch', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'music',
      entityId: 3435,
      mediaType: 'video',
    })
    mediaServiceMock.fetchRawMedia.mockResolvedValue(
      streamResult('video/webm', 206)
    )
    const context = createContext('music/3435/video', { range: 'bytes=0-9' })

    await GET(context)

    expect(mediaServiceMock.fetchRawMedia).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ signal: context.request.signal })
    )
  })

  it('answers 503 with Retry-After: 2 when the upstream host throttles', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'music',
      entityId: 3435,
      mediaType: 'video',
    })
    mediaServiceMock.fetchRawMedia.mockRejectedValue(
      new UpstreamThrottledError('throttled')
    )

    const response = await GET(createContext('music/3435/video'))

    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('2')
  })

  it('keeps the generic Retry-After for other infra failures', async () => {
    mediaServiceMock.parsePath.mockReturnValue({
      entityType: 'music',
      entityId: 3435,
      mediaType: 'video',
    })
    mediaServiceMock.fetchRawMedia.mockRejectedValue(
      new InfraError(ErrorCodes.EXTERNAL_API_ERROR, 'down')
    )

    const response = await GET(createContext('music/3435/video'))

    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('30')
  })
})

describe('GET /media/music/:id/video, kept by the CDN only', () => {
  const VIDEO = 'music/7/video'
  const parsed = { entityType: 'music', entityId: 7, mediaType: 'video' }
  const viaEdge = (extra: object = {}) => ({ 'cf-ray': 'x', ...extra })

  beforeEach(() => {
    vi.clearAllMocks()
    mediaServiceMock.parsePath.mockReturnValue(parsed)
    mediaServiceMock.fetchRawMedia.mockImplementation(async (_path, options) =>
      options.isWhole
        ? { ...streamResult('video/webm'), contentLength: '3' }
        : streamResult('video/webm', 206)
    )
  })

  it('streams the first play and has the CDN fetch the whole file', async () => {
    edge.isWarm.mockResolvedValue(false)
    const response = await GET(createContext(VIDEO, viaEdge()))
    expect(response.status).toBe(206)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(edge.startWarm).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/media/music/7/video/file',
      })
    )
  })

  it('sends later plays to the copy of the CDN', async () => {
    edge.isWarm.mockResolvedValue(true)
    const response = await GET(createContext(VIDEO, viaEdge()))
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('/media/music/7/video/file')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(mediaServiceMock.fetchRawMedia).not.toHaveBeenCalled()
  })

  it('does not move a play that already started', async () => {
    edge.isWarm.mockResolvedValue(true)
    const range = viaEdge({ range: 'bytes=500-' })
    const response = await GET(createContext(VIDEO, range))
    expect(response.status).toBe(206)
  })

  it('only gets the file ready when that is all that was asked', async () => {
    edge.isWarm.mockResolvedValue(false)
    const response = await GET(
      createContext(VIDEO, viaEdge({ 'x-music-warm': '1' }))
    )
    expect(response.status).toBe(204)
    expect(edge.startWarm).toHaveBeenCalledTimes(1)
    expect(mediaServiceMock.fetchRawMedia).not.toHaveBeenCalled()
  })

  it('fills nothing without a CDN in front', async () => {
    await GET(createContext(VIDEO))
    expect(edge.startWarm).not.toHaveBeenCalled()
  })

  it('answers the copy whole: the CDN keeps it, the browser does not', async () => {
    const response = await GET(
      createContext(`${VIDEO}/file`, viaEdge({ range: 'bytes=5-9' }))
    )
    expect(mediaServiceMock.parsePath).toHaveBeenCalledWith(VIDEO)
    expect(mediaServiceMock.fetchRawMedia).toHaveBeenCalledWith(
      parsed,
      expect.objectContaining({ isWhole: true })
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(response.headers.get('cloudflare-cdn-cache-control')).toContain(
      'max-age=2592000'
    )
    // Without a length the CDN cannot cut ranges.
    expect(response.headers.get('content-length')).toBe('3')
    expect((await response.arrayBuffer()).byteLength).toBe(3)
  })

  it.each([
    ['of unknown length', null],
    ['too large', String(200 * 1024 * 1024)],
  ])('does not have the CDN keep a file %s', async (_, contentLength) => {
    mediaServiceMock.fetchRawMedia.mockResolvedValue({
      ...streamResult('video/webm'),
      contentLength,
    })
    const response = await GET(createContext(`${VIDEO}/file`, viaEdge()))
    expect(response.status).toBe(200)
    expect(response.headers.get('cloudflare-cdn-cache-control')).toBeNull()
  })

  it('does not hand over a file that came cut', async () => {
    mediaServiceMock.fetchRawMedia.mockResolvedValue({
      ...streamResult('video/webm'),
      contentLength: '9',
    })
    const response = await GET(createContext(`${VIDEO}/file`, viaEdge()))
    expect(response.status).toBeGreaterThanOrEqual(500)
  })
})
