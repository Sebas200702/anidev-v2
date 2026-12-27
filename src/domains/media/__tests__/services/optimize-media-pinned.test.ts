/**
 * The pipeline when the URL names one stored picture.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  signature: vi.fn(),
  candidates: vi.fn(),
  fetchBuffer: vi.fn(),
  optimize: vi.fn(),
  remember: vi.fn(),
  set: vi.fn(),
}))
vi.mock('@media/services/asset-signature', () => ({
  getAssetSignature: m.signature,
  rememberAssetSignature: m.remember,
}))
vi.mock('@media/services/resolve-media', () => ({
  resolveMediaCandidates: m.candidates,
}))
vi.mock('@media/services/fetch-image-buffer', () => ({
  fetchImageBuffer: m.fetchBuffer,
}))
vi.mock('@media/services/image-optimizer', () => ({
  optimizeMediaImageBuffer: m.optimize,
}))
vi.mock('@media/cache/media-cache', () => ({
  mediaCache: { key: () => 'k', get: vi.fn(), set: m.set },
}))
vi.mock('@lib/cache', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  withCache: async (input: {
    compute: () => Promise<unknown>
    shouldCache: (value: unknown) => boolean
    setCache: (key: string, value: unknown) => Promise<void>
  }) => {
    const value = await input.compute()
    if (input.shouldCache(value)) await input.setCache('k', value)
    return value
  },
}))
vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', APP_BASE_URL: 'http://x' },
}))

import { optimizeMedia } from '@media/services/optimize-media'
import { MediaEntity, MediaSize, MediaType } from '@media/types/media-types'
import { toPictureTag } from '@media/utils/picture-tag'
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

const params = {
  entityType: MediaEntity.ANIME,
  entityId: 1,
  mediaType: MediaType.BACKGROUND,
  mediaSize: MediaSize.DEFAULT,
}
const asset = (src: string) => ({
  id: 1,
  mediaType: 'background',
  src,
  size: null,
})
const pin = toPictureTag('https://a/2.jpg')

/** What the database holds for the slot at compute time. */
const stored = (...srcs: string[]) =>
  m.candidates.mockImplementation(async (_, __, ___, onAssets) => {
    onAssets?.(srcs.map(asset))
    return srcs.map(asset)
  })

beforeEach(() => {
  vi.clearAllMocks()
  stored('https://a/1.jpg', 'https://a/2.jpg')
  m.signature.mockResolvedValue({ hash: 'old', tags: [] })
  m.remember.mockImplementation(async (_, rows: { src: string }[]) => ({
    hash: rows.map(({ src }) => src).join(),
    tags: [],
  }))
  m.fetchBuffer.mockResolvedValue(Buffer.from('x'))
  m.optimize.mockResolvedValue({ buffer: Buffer.from('y'), mimeType: 'i' })
})

describe('optimizeMedia with a pinned picture', () => {
  it('serves that picture from any position, without a signature', async () => {
    const result = await optimizeMedia(params, { pin })
    expect(m.fetchBuffer).toHaveBeenCalledWith('https://a/2.jpg')
    expect(m.fetchBuffer).toHaveBeenCalledTimes(1)
    expect(result.isFallback).toBeUndefined()
    expect(m.signature).not.toHaveBeenCalled()
  })

  it('marks another picture as a stand-in when the named one is gone', async () => {
    m.fetchBuffer.mockImplementation(async (src: string) => {
      if (src.endsWith('2.jpg')) {
        throw new InfraError(ErrorCodes.EXTERNAL_API_ERROR, 'gone', {
          status: 404,
        })
      }
      return Buffer.from('x')
    })
    expect((await optimizeMedia(params, { pin })).isFallback).toBe(true)
  })
})

describe('optimizeMedia and the stored rows', () => {
  it('stores the bytes under the rows they came from, not a cached signature', async () => {
    stored('https://a/new.jpg')
    const result = await optimizeMedia(params, { asset: 'old' })
    await vi.waitFor(() => expect(m.set).toHaveBeenCalled())
    expect(m.set.mock.calls[0][1]).toMatchObject({ asset: 'https://a/new.jpg' })
    expect(result.asset).toBe('https://a/new.jpg')
    expect(m.remember).toHaveBeenCalled()
  })

  it('serves and stores nothing for a named picture that was removed', async () => {
    stored('https://a/1.jpg')
    const result = await optimizeMedia(params, { pin })
    expect(result.isGone).toBe(true)
    expect(m.fetchBuffer).not.toHaveBeenCalled()
    expect(m.set).not.toHaveBeenCalled()
  })
})
