/**
 * Tests for {@link fetchRawMedia} streaming delivery.
 *
 * @module domains/media/__tests__/services/fetch-raw-media
 * @remarks
 * Covers the null-path {@link DomainError}, the placeholder {@link DomainError}
 * (`MEDIA_NOT_FOUND`), MIME allowlist rejection, and Range passthrough. The
 * media cache, resolver, and stream fetcher are mocked; no filesystem or
 * network access occurs. Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { MediaEntity, MediaSize, MediaType } from '@media/types/media-enums'

vi.mock('@media/config', () => ({
  mediaServiceConfig: {
    defaultPlaceholderUrl: 'http://localhost/placeholder.webp',
  },
}))

const {
  getRawMeta,
  setRawMeta,
  resolveMedia,
  fetchMediaStream,
  openMusicRange,
} = vi.hoisted(() => ({
  getRawMeta: vi.fn(),
  setRawMeta: vi.fn(),
  resolveMedia: vi.fn(),
  fetchMediaStream: vi.fn(),
  openMusicRange: vi.fn(),
}))
vi.mock('@media/cache/media-cache', () => ({
  mediaCache: { getRawMeta, setRawMeta },
}))
vi.mock('@media/services/resolve-media', () => ({ resolveMedia }))
vi.mock('@media/services/media-fetch', () => ({ fetchMediaStream }))
vi.mock('@media/services/music-store', () => ({ openMusicRange }))

import type { SemanticMediaPath } from '@media/types/media-asset-types'
import { fetchRawMedia } from '@media/services/fetch-raw-media'

const path: SemanticMediaPath = {
  entityType: MediaEntity.MUSIC,
  entityId: 1,
  mediaType: MediaType.POSTER,
  mediaSize: MediaSize.DEFAULT,
  mediaId: 1,
}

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
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('fetchRawMedia', () => {
  it('throws a DomainError for a null path', async () => {
    await expect(fetchRawMedia(null)).rejects.toBeInstanceOf(DomainError)
  })

  it('throws MEDIA_NOT_FOUND when the resolved asset is the placeholder', async () => {
    getRawMeta.mockResolvedValue(null)
    resolveMedia.mockResolvedValue({ src: 'http://localhost/placeholder.webp' })

    await expect(fetchRawMedia(path)).rejects.toMatchObject({
      code: ErrorCodes.MEDIA_NOT_FOUND,
    })
    await expect(fetchRawMedia(path)).rejects.toBeInstanceOf(DomainError)
  })

  it('rejects text/html upstreams as DomainError', async () => {
    getRawMeta.mockResolvedValue(null)
    resolveMedia.mockResolvedValue({ src: 'https://cdn/page.html' })
    fetchMediaStream.mockResolvedValue(streamResult('text/html'))

    await expect(fetchRawMedia(path)).rejects.toBeInstanceOf(DomainError)
    await expect(fetchRawMedia(path)).rejects.toMatchObject({
      code: ErrorCodes.INVALID_IMAGE_PATH,
    })
  })

  it('streams without touching the filesystem and forwards Range', async () => {
    getRawMeta.mockResolvedValue(null)
    resolveMedia.mockResolvedValue({ src: 'https://cdn/song.mp3' })
    fetchMediaStream.mockResolvedValue({
      ...streamResult('audio/mpeg', 206),
      contentRange: 'bytes 0-2/1000',
      contentLength: '3',
    })

    const result = await fetchRawMedia(path, { range: 'bytes=0-2' })

    expect(fetchMediaStream).toHaveBeenCalledWith('https://cdn/song.mp3', {
      range: 'bytes=0-2',
    })
    expect(setRawMeta).toHaveBeenCalledWith(
      expect.objectContaining({ entityType: MediaEntity.MUSIC }),
      { src: 'https://cdn/song.mp3' }
    )
    expect(result.status).toBe(206)
    expect(result.contentRange).toBe('bytes 0-2/1000')
    expect(result.mimeType).toBe('audio/mpeg')
  })

  it('asks for the first chunk when a video request carries no Range', async () => {
    getRawMeta.mockResolvedValue({ src: 'https://cdn/clip.webm' })
    fetchMediaStream.mockResolvedValue(streamResult('video/webm', 206))

    await fetchRawMedia({ ...path, mediaType: 'video' as MediaType })

    expect(fetchMediaStream).toHaveBeenCalledWith('https://cdn/clip.webm', {
      range: 'bytes=0-',
    })
  })

  it('forwards a client Range on a video request unchanged', async () => {
    getRawMeta.mockResolvedValue({ src: 'https://cdn/clip.webm' })
    fetchMediaStream.mockResolvedValue(streamResult('video/webm', 206))

    await fetchRawMedia(
      { ...path, mediaType: 'video' as MediaType },
      { range: 'bytes=100-199' }
    )

    expect(fetchMediaStream).toHaveBeenCalledWith('https://cdn/clip.webm', {
      range: 'bytes=100-199',
    })
  })

  it('serves a music video from the store when it can', async () => {
    getRawMeta.mockResolvedValue({ src: 'https://cdn/clip.webm' })
    const stored = streamResult('video/webm', 206)
    openMusicRange.mockResolvedValueOnce(stored)

    const result = await fetchRawMedia({
      ...path,
      mediaType: 'video' as MediaType,
    })

    expect(result.stream).toBe(stored.stream)
    expect(fetchMediaStream).not.toHaveBeenCalled()
  })

  it('leaves a rangeless audio request untouched', async () => {
    getRawMeta.mockResolvedValue({ src: 'https://cdn/song.mp3' })
    fetchMediaStream.mockResolvedValue(streamResult('audio/mpeg'))

    await fetchRawMedia({ ...path, mediaType: 'audio' as MediaType })

    expect(fetchMediaStream).toHaveBeenCalledWith('https://cdn/song.mp3', {
      range: undefined,
    })
  })

  it.each(['image/svg+xml', 'image/svg+xml; charset=utf-8'])(
    'rejects %s as DomainError',
    async (mimeType) => {
      getRawMeta.mockResolvedValue(null)
      resolveMedia.mockResolvedValue({ src: 'https://cdn/x.svg' })
      fetchMediaStream.mockResolvedValue(
        streamResult(mimeType.split(';')[0] as string)
      )

      await expect(fetchRawMedia(path)).rejects.toBeInstanceOf(DomainError)
    }
  )

  it.each(['image/png', 'image/jpeg', 'image/webp', 'image/avif'])(
    'allows raster %s',
    async (mimeType) => {
      getRawMeta.mockResolvedValue(null)
      resolveMedia.mockResolvedValue({ src: 'https://cdn/x.img' })
      fetchMediaStream.mockResolvedValue(streamResult(mimeType))

      await expect(fetchRawMedia(path)).resolves.toMatchObject({ mimeType })
    }
  )

  it('reuses the cached src without re-resolving', async () => {
    getRawMeta.mockResolvedValue({ src: 'https://cdn/cached.mp3' })
    fetchMediaStream.mockResolvedValue(streamResult('audio/mpeg'))

    const result = await fetchRawMedia(path)

    expect(resolveMedia).not.toHaveBeenCalled()
    expect(fetchMediaStream).toHaveBeenCalledWith('https://cdn/cached.mp3', {
      range: undefined,
    })
    expect(result.src).toBe('https://cdn/cached.mp3')
  })

  it.each([
    '/placeholders/music-cover.svg',
    '/placeholders/music-cover-small.svg',
  ])(
    'treats the entity placeholder %s as not found without caching it',
    async (src) => {
      getRawMeta.mockResolvedValue(null)
      resolveMedia.mockResolvedValue({ src })

      await expect(fetchRawMedia(path)).rejects.toMatchObject({
        code: ErrorCodes.MEDIA_NOT_FOUND,
      })
      expect(setRawMeta).not.toHaveBeenCalled()
      expect(fetchMediaStream).not.toHaveBeenCalled()
    }
  )

  it('ignores a cached placeholder src and resolves again', async () => {
    getRawMeta.mockResolvedValue({ src: '/placeholders/music-cover.svg' })
    resolveMedia.mockResolvedValue({ src: 'https://cdn/song.mp3' })
    fetchMediaStream.mockResolvedValue(streamResult('audio/mpeg'))

    const result = await fetchRawMedia(path)

    expect(resolveMedia).toHaveBeenCalledTimes(1)
    expect(result.src).toBe('https://cdn/song.mp3')
    expect(fetchMediaStream).toHaveBeenCalledWith('https://cdn/song.mp3', {
      range: undefined,
    })
  })
})
