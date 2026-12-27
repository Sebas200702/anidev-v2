/**
 * Route-level tests for the `/media` cache-miss budget.
 *
 * @module middleware/__tests__/media-route-budget
 * @remarks
 * Exercises `GET /media/[...path]` with the media service and Redis mocked:
 * misses (optimizer hook, streamed media) and invalid paths spend the strict
 * `rl:media:<ip>` budget; an over-budget miss answers 429 without reaching the
 * origin.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: () => Promise.resolve({ hash: 'sig', tags: [] }),
  toAssetETag: (key: string) => `"${key}"`,
}))

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost',
  },
}))

const { evalMock, mediaServiceMock } = vi.hoisted(() => ({
  evalMock: vi.fn(),
  mediaServiceMock: {
    parsePath: vi.fn(),
    optimizeMedia: vi.fn(),
    fetchRawMedia: vi.fn(),
  },
}))
vi.mock('@lib/cache/client', () => ({ redis: { eval: evalMock } }))
vi.mock('@media/services/media', () => ({ mediaService: mediaServiceMock }))

const { GET } = await import('@/pages/media/[...path]')

const IP = '198.51.100.20'
const MISS_KEY = `rl:media:${IP}`

const call = (path: string, range?: string) =>
  GET({
    request: new Request(`http://localhost/media/${path}`, {
      headers: {
        'cf-connecting-ip': IP,
        ...(range ? { Range: range } : {}),
      },
    }),
    params: { path },
  } as unknown as Parameters<typeof GET>[0]) as Promise<Response>

const image = { buffer: new Uint8Array([1]), mimeType: 'image/webp' }
const poster = {
  entityType: 'anime',
  entityId: 20,
  mediaType: 'poster',
  mediaSize: 'large',
}
const audio = {
  entityType: 'music',
  entityId: 1,
  mediaType: 'audio',
  mediaSize: 'default',
}

beforeEach(() => {
  vi.clearAllMocks()
  evalMock.mockResolvedValue([1, 60])
})

describe('GET /media miss budget', () => {
  it('hands the optimizer a miss hook that charges rl:media:<ip>', async () => {
    mediaServiceMock.parsePath.mockReturnValue(poster)
    mediaServiceMock.optimizeMedia.mockResolvedValue(image)

    const response = await call('anime/20/poster/large')

    expect(response.status).toBe(200)
    expect(evalMock).not.toHaveBeenCalled()
    const hooks = mediaServiceMock.optimizeMedia.mock.calls[0][2]
    await hooks.onCacheMiss()
    expect(evalMock.mock.calls[0][2]).toBe(MISS_KEY)
  })

  it('answers 429 with Retry-After when the optimizer reports an over-budget miss', async () => {
    mediaServiceMock.parsePath.mockReturnValue(poster)
    evalMock.mockResolvedValue([301, 33])
    mediaServiceMock.optimizeMedia.mockImplementation(
      async (_path, _options, hooks) => {
        await hooks.onCacheMiss()
        return image
      }
    )

    const response = await call('anime/20/poster/large')

    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('33')
    await expect(response.json()).resolves.toMatchObject({
      code: 'RATE_LIMITED',
    })
  })

  it('charges streamed media and never opens the upstream stream over budget', async () => {
    mediaServiceMock.parsePath.mockReturnValue(audio)
    evalMock.mockResolvedValue([301, 5])

    const response = await call('music/1/audio/default')

    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('5')
    expect(evalMock.mock.calls[0][2]).toBe(MISS_KEY)
    expect(mediaServiceMock.fetchRawMedia).not.toHaveBeenCalled()
  })

  it('charges a stream once: its first chunk pays, follow-up chunks are free', async () => {
    mediaServiceMock.parsePath.mockReturnValue(audio)
    mediaServiceMock.fetchRawMedia.mockImplementation(async () => ({
      stream: new ReadableStream(),
      mimeType: 'video/mp4',
      status: 206,
      contentRange: 'bytes 0-1/2',
      contentLength: '2',
    }))

    await call('music/1/audio/default', 'bytes=0-')
    expect(evalMock).toHaveBeenCalledTimes(1)

    await call('music/1/audio/default', 'bytes=8388608-')
    await call('music/1/audio/default', 'bytes=16777216-')
    expect(evalMock).toHaveBeenCalledTimes(1)
  })

  it('charges an invalid path against the miss budget', async () => {
    mediaServiceMock.parsePath.mockReturnValue(null)

    const response = await call('anime/abc/poster')

    expect(response.status).toBe(400)
    expect(evalMock.mock.calls[0][2]).toBe(MISS_KEY)
    expect(mediaServiceMock.optimizeMedia).not.toHaveBeenCalled()
  })
})
