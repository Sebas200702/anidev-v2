/**
 * Unit tests for the manga page-image proxy service.
 *
 * @module domains/manga/__tests__/services/manga-image
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    STREAM_SIGNING_SECRET: 'y'.repeat(32),
  } as Record<string, string>,
}))
vi.mock('@config/env', () => ({ env: envMock.env }))
vi.mock('../../services/manga-image/constants', async (original) => ({
  ...(await original<object>()),
  MANGA_IMAGE_RETRY_DELAY_MS: 0,
}))

const cache = vi.hoisted(() => ({
  getCachedMangaImage: vi.fn(),
  cacheMangaImage: vi.fn(async () => undefined),
}))
vi.mock('../../cache/manga-image-cache', () => cache)

const optimizer = vi.hoisted(() => ({ optimizeImageBuffer: vi.fn() }))
vi.mock('@media/utils/image/optimize-util', () => optimizer)

const upstream = vi.hoisted(() => ({ fetchUpstreamStream: vi.fn() }))
vi.mock('../../../streaming/services/upstream-fetch', () => upstream)

const { mintMangaImageToken } = await import('../../services/manga-image-token')
const { mangaImageService } = await import('../../services/manga-image')

const imageResponse = (type: string | null = 'image/webp') =>
  new Response(
    new Uint8Array([1, 2, 3]),
    type ? { headers: { 'content-type': type } } : {}
  )

beforeEach(() => {
  vi.clearAllMocks()
  cache.getCachedMangaImage.mockResolvedValue(undefined)
})

describe('mangaImageService.fetchImage hosts', () => {
  it('refuses a plain http image url before any fetch', async () => {
    const token = mintMangaImageToken({ url: 'http://img.example.com/1.jpg' })
    await expect(mangaImageService.fetchImage(token)).rejects.toMatchObject({
      code: 'STREAM_HOST_NOT_ALLOWED',
    })
    expect(upstream.fetchUpstreamStream).not.toHaveBeenCalled()
  })

  it('sends the MangaPill Referer and the short ttl on MangaDex nodes', async () => {
    upstream.fetchUpstreamStream.mockImplementation(async () => imageResponse())
    const pill = mintMangaImageToken({
      url: 'https://cdn.readdetectiveconan.com/file/mangapill/i/1.jpeg',
    })
    await mangaImageService.fetchImage(pill)
    expect(upstream.fetchUpstreamStream).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: expect.objectContaining({ Referer: 'https://mangapill.com/' }),
      })
    )
    const dex = mintMangaImageToken({
      url: 'https://abc.mangadex.network/data/h/1.png',
    })
    await mangaImageService.fetchImage(dex)
    expect(cache.cacheMangaImage).toHaveBeenLastCalledWith(
      'https://abc.mangadex.network/data/h/1.png',
      'image/webp',
      expect.any(Buffer),
      600
    )
  })

  it('accepts an octet-stream image from a profiled host', async () => {
    upstream.fetchUpstreamStream.mockResolvedValue(
      imageResponse('application/octet-stream')
    )
    const token = mintMangaImageToken({
      url: 'https://i1.mangakatana.com/token/1.jpg',
    })
    const response = await mangaImageService.fetchImage(token)
    expect(response.headers.get('content-type')).toBe('image/jpeg')
  })
})

describe('mangaImageService.fetchImage', () => {
  it('fetches the signed url directly with the token headers', async () => {
    upstream.fetchUpstreamStream.mockResolvedValue(imageResponse())
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/1.webp',
      headers: { Referer: 'https://manhwaweb.com/' },
    })
    const response = await mangaImageService.fetchImage(token)
    expect(upstream.fetchUpstreamStream).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://img.example.com/p/1.webp',
        direct: true,
        headers: expect.objectContaining({ Referer: 'https://manhwaweb.com/' }),
      })
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(response.headers.get('cache-control')).toBe('private, max-age=3600')
  })

  it('falls back to an image type when the upstream sends none', async () => {
    upstream.fetchUpstreamStream.mockResolvedValue(imageResponse(null))
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/1.png',
    })
    const response = await mangaImageService.fetchImage(token)
    expect(response.headers.get('content-type')).toBe('image/png')
  })

  it('refuses an upstream that answers with a page instead of an image', async () => {
    upstream.fetchUpstreamStream.mockResolvedValue(imageResponse('text/html'))
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/1.jpg',
    })
    await expect(mangaImageService.fetchImage(token)).rejects.toMatchObject({
      code: 'STREAM_UPSTREAM_ERROR',
    })
  })

  it('refuses private hosts before any network call', async () => {
    const token = mintMangaImageToken({ url: 'http://127.0.0.1/p/1.jpg' })
    await expect(mangaImageService.fetchImage(token)).rejects.toMatchObject({
      code: 'STREAM_HOST_NOT_ALLOWED',
    })
    expect(upstream.fetchUpstreamStream).not.toHaveBeenCalled()
  })

  it('rejects an invalid token without touching the network', async () => {
    await expect(mangaImageService.fetchImage('bad')).rejects.toMatchObject({
      code: 'SIGNATURE_INVALID',
    })
    expect(upstream.fetchUpstreamStream).not.toHaveBeenCalled()
  })

  it('retries a transient network failure and then serves the image', async () => {
    const reset = Object.assign(new AggregateError([], 'connect'), {
      code: 'ETIMEDOUT',
    })
    upstream.fetchUpstreamStream
      .mockRejectedValueOnce(reset)
      .mockResolvedValueOnce(imageResponse())
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/1.webp',
    })
    const response = await mangaImageService.fetchImage(token)
    expect(response.status).toBe(200)
    expect(upstream.fetchUpstreamStream).toHaveBeenCalledTimes(2)
  })

  it('turns a persistent network failure into a typed 503, never an unknown 500', async () => {
    upstream.fetchUpstreamStream.mockRejectedValue(
      new TypeError('fetch failed')
    )
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/1.webp',
    })
    await expect(mangaImageService.fetchImage(token)).rejects.toMatchObject({
      code: 'STREAM_UPSTREAM_ERROR',
    })
    expect(upstream.fetchUpstreamStream).toHaveBeenCalledTimes(4)
  })

  it('does not retry a verdict that will not change, such as a 403', async () => {
    const { streamUpstreamError } = await import('../../../streaming/errors')
    upstream.fetchUpstreamStream.mockRejectedValue(
      streamUpstreamError({ status: 403 })
    )
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/1.webp',
    })
    await expect(mangaImageService.fetchImage(token)).rejects.toMatchObject({
      code: 'STREAM_UPSTREAM_ERROR',
    })
    expect(upstream.fetchUpstreamStream).toHaveBeenCalledTimes(1)
  })

  it('retries a throttled 429 and serves the image once it clears', async () => {
    const { streamUpstreamError } = await import('../../../streaming/errors')
    upstream.fetchUpstreamStream
      .mockRejectedValueOnce(streamUpstreamError({ status: 429 }))
      .mockRejectedValueOnce(streamUpstreamError({ status: 404 }))
      .mockResolvedValueOnce(imageResponse())
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/4.webp',
    })
    const response = await mangaImageService.fetchImage(token)
    expect(response.status).toBe(200)
    expect(upstream.fetchUpstreamStream).toHaveBeenCalledTimes(3)
  })

  it('keeps retrying direct and never leaves through a proxy', async () => {
    const { streamUpstreamError } = await import('../../../streaming/errors')
    upstream.fetchUpstreamStream.mockRejectedValue(
      streamUpstreamError({ status: 404 })
    )
    const globalFetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(imageResponse())
    try {
      const token = mintMangaImageToken({
        url: 'https://img.example.com/p/5.webp',
      })
      await expect(mangaImageService.fetchImage(token)).rejects.toMatchObject({
        code: 'STREAM_UPSTREAM_ERROR',
      })
      expect(upstream.fetchUpstreamStream).toHaveBeenCalledTimes(4)
      expect(globalFetch).not.toHaveBeenCalled()
    } finally {
      globalFetch.mockRestore()
    }
  })

  it('serves a cache hit without touching the upstream', async () => {
    cache.getCachedMangaImage.mockResolvedValue({
      contentType: 'image/webp',
      body: Buffer.from([9, 9]),
    })
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/1.webp',
    })
    const response = await mangaImageService.fetchImage(token)
    expect(upstream.fetchUpstreamStream).not.toHaveBeenCalled()
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(response.headers.get('x-manga-cache')).toBe('hit')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(
      new Uint8Array([9, 9])
    )
  })

  it('stores a fetched image and answers with the same bytes', async () => {
    upstream.fetchUpstreamStream.mockResolvedValue(imageResponse())
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/2.webp',
    })
    const response = await mangaImageService.fetchImage(token)
    expect(response.headers.get('x-manga-cache')).toBe('miss')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(
      new Uint8Array([1, 2, 3])
    )
    expect(cache.cacheMangaImage).toHaveBeenCalledWith(
      'https://img.example.com/p/2.webp',
      'image/webp',
      expect.any(Buffer),
      1800
    )
  })

  it('coalesces concurrent requests for the same image into one fetch', async () => {
    upstream.fetchUpstreamStream.mockImplementation(async () => {
      await new Promise((done) => setTimeout(done, 20))
      return imageResponse()
    })
    const token = mintMangaImageToken({
      url: 'https://img.example.com/p/3.webp',
    })
    const [a, b] = await Promise.all([
      mangaImageService.fetchImage(token),
      mangaImageService.fetchImage(token),
    ])
    expect(upstream.fetchUpstreamStream).toHaveBeenCalledTimes(1)
    expect(new Uint8Array(await a.arrayBuffer())).toEqual(
      new Uint8Array(await b.arrayBuffer())
    )
  })
})

describe('mangaImageService.fetchImage light size', () => {
  const token = () =>
    mintMangaImageToken({ url: 'https://img.example.com/p/1.png' })

  it('serves a smaller webp and keeps it next to the original', async () => {
    upstream.fetchUpstreamStream.mockResolvedValue(imageResponse('image/png'))
    optimizer.optimizeImageBuffer.mockResolvedValue({
      buffer: Buffer.from([9]),
      mimeType: 'image/webp',
    })
    const response = await mangaImageService.fetchImage(token(), 'light')
    expect(optimizer.optimizeImageBuffer).toHaveBeenCalledWith(
      expect.any(Buffer),
      expect.objectContaining({ width: 960, format: 'webp' })
    )
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(cache.cacheMangaImage).toHaveBeenCalledWith(
      'https://img.example.com/p/1.png#light',
      'image/webp',
      Buffer.from([9]),
      expect.any(Number)
    )
  })

  it('answers the kept light copy without fetching anything', async () => {
    cache.getCachedMangaImage.mockImplementation(async (key: string) =>
      key.endsWith('#light')
        ? { contentType: 'image/webp', body: Buffer.from([9]) }
        : undefined
    )
    const response = await mangaImageService.fetchImage(token(), 'light')
    expect(response.headers.get('x-manga-cache')).toBe('hit')
    expect(upstream.fetchUpstreamStream).not.toHaveBeenCalled()
  })

  it('serves the original when it cannot be made smaller', async () => {
    upstream.fetchUpstreamStream.mockResolvedValue(imageResponse('image/png'))
    optimizer.optimizeImageBuffer.mockRejectedValue(new Error('corrupt'))
    const response = await mangaImageService.fetchImage(token(), 'light')
    expect(response.headers.get('content-type')).toBe('image/png')
  })

  it('leaves the original alone without the size', async () => {
    upstream.fetchUpstreamStream.mockResolvedValue(imageResponse('image/png'))
    await mangaImageService.fetchImage(token())
    expect(optimizer.optimizeImageBuffer).not.toHaveBeenCalled()
  })
})
