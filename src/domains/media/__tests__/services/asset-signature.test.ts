/**
 * The signature that ties cached image bytes to the stored pictures.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const cache = vi.hoisted(() => ({ cacheGet: vi.fn(), cacheSet: vi.fn() }))
vi.mock('@lib/cache', () => cache)
vi.mock('@lib/cache/config', () => ({ CacheTtl: { VeryLong: 604800 } }))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
const resolve = vi.hoisted(() => vi.fn())
const cover = vi.hoisted(() => vi.fn())
vi.mock('@media/services/resolve-media-assets', () => ({
  resolveMediaAssets: resolve,
  resolveMusicCover: cover,
}))

import { getAssetSignature, toAssetETag } from '@media/services/asset-signature'
import {
  dropEntityRevisions,
  loadEntityRevisions,
} from '@utils/entity-revision'
import { MediaEntity, MediaSize, MediaType } from '@media/types/media-types'

const params = {
  entityType: MediaEntity.ANIME,
  entityId: 1,
  mediaType: MediaType.POSTER,
  mediaSize: MediaSize.LARGE,
}
const rows = (...srcs: string[]) => srcs.map((src) => ({ src, size: 'large' }))

beforeEach(() => {
  vi.resetAllMocks()
  resolve.mockResolvedValue(rows('https://a/1.jpg'))
})

describe('getAssetSignature', () => {
  it('changes when a stored src or its order changes', async () => {
    const first = await getAssetSignature(params)
    resolve.mockResolvedValue(rows('https://a/2.jpg'))
    expect(await getAssetSignature(params)).not.toEqual(first)
    resolve.mockResolvedValue(rows('https://a/1.jpg', 'https://a/2.jpg'))
    const ordered = await getAssetSignature(params)
    resolve.mockResolvedValue(rows('https://a/2.jpg', 'https://a/1.jpg'))
    expect((await getAssetSignature(params)).hash).not.toBe(ordered.hash)
  })

  it('answers from a fresh cached value without reading the database', async () => {
    cache.cacheGet.mockResolvedValue({ hash: 'abc', tags: [], at: Date.now() })
    expect(await getAssetSignature(params)).toMatchObject({ hash: 'abc' })
    expect(resolve).not.toHaveBeenCalled()
  })

  it('reads again once the value is old, keeping it if the read fails', async () => {
    cache.cacheGet.mockResolvedValue({ hash: 'abc', tags: [], at: 0 })
    expect((await getAssetSignature(params)).hash).not.toBe('abc')
    resolve.mockRejectedValue(new Error('db down'))
    expect((await getAssetSignature(params)).hash).toBe('abc')
  })

  it('keeps one entry per entity and type, short lived without pictures', async () => {
    await getAssetSignature({ ...params, mediaId: 7 })
    await getAssetSignature({ ...params, mediaSize: MediaSize.SMALL })
    const [first, second] = cache.cacheSet.mock.calls
    expect(second[0]).toBe(first[0])
    resolve.mockResolvedValue([])
    await getAssetSignature(params)
    expect(cache.cacheSet.mock.calls[2][2]).toEqual({ ttlSeconds: 300 })
  })

  it('reads again for a tag it does not know, but not on every request', async () => {
    cache.cacheGet.mockResolvedValue({ hash: 'a', tags: [], at: Date.now() })
    await getAssetSignature(params, { tag: 'new' })
    expect(resolve).not.toHaveBeenCalled()
    cache.cacheGet.mockResolvedValue({ hash: 'a', tags: [], at: 0 })
    const { tags } = await getAssetSignature(params, { tag: 'new' })
    expect(tags).toHaveLength(1)
  })

  it('survives a failing cache', async () => {
    cache.cacheGet.mockRejectedValue(new Error('down'))
    cache.cacheSet.mockRejectedValue(new Error('down'))
    await expect(getAssetSignature(params)).resolves.toMatchObject({
      hash: expect.any(String),
    })
  })
})

describe('toAssetETag', () => {
  it('is a strong quoted tag that follows the cache key', () => {
    expect(toAssetETag('a')).toMatch(/^"[0-9a-f]{32}"$/)
    expect(toAssetETag('a')).not.toBe(toAssetETag('b'))
  })
})

describe('getAssetSignature cost', () => {
  it('announces a read only for an unknown or forced slot', async () => {
    const onRead = vi.fn()
    await getAssetSignature(params, { onRead })
    cache.cacheGet.mockResolvedValue({ hash: 'a', tags: [], at: 0 })
    await getAssetSignature(params, { onRead })
    expect(onRead).toHaveBeenCalledTimes(1)
    cache.cacheGet.mockResolvedValue({ hash: 'a', tags: [], at: Date.now() })
    await getAssetSignature(params, { onRead, isForced: true })
    expect(onRead).toHaveBeenCalledTimes(2)
  })

  it('does not read when the announcement is refused', async () => {
    const onRead = vi.fn().mockRejectedValue(new Error('limited'))
    await expect(getAssetSignature(params, { onRead })).rejects.toThrow()
    expect(resolve).not.toHaveBeenCalled()
  })

  it('never looks a music cover up outside', async () => {
    const song = {
      ...params,
      entityType: MediaEntity.MUSIC,
      mediaType: 'cover' as MediaType,
    }
    cover.mockResolvedValue(undefined)
    await expect(getAssetSignature(song)).resolves.toMatchObject({ hash: '' })
    expect(cover).toHaveBeenCalledWith(1, { isCachedOnly: true })
    expect(resolve).not.toHaveBeenCalled()
    expect(cache.cacheSet).not.toHaveBeenCalled()
  })
})

describe('getAssetSignature and the entity revision', () => {
  const load = (...own: number[]) =>
    loadEntityRevisions(
      [
        { entityType: '*', entityId: 0, revision: 10 },
        ...own.map((revision) => ({
          entityType: 'anime',
          entityId: 1,
          revision,
        })),
      ],
      { isFull: true }
    )
  const entry = { hash: 'abc', tags: [], at: Date.now(), revision: 10 }

  beforeEach(() => cache.cacheGet.mockResolvedValue(entry))
  afterEach(() => dropEntityRevisions())

  it('keeps a fresh entry read at the current revision', async () => {
    load()
    expect(await getAssetSignature(params)).toMatchObject({ revision: 10 })
    expect(resolve).not.toHaveBeenCalled()
  })

  it('reads again once the revision moved past the entry', async () => {
    load(71)
    const signed = await getAssetSignature(params)
    expect(resolve).toHaveBeenCalled()
    expect(signed.hash).not.toBe('abc')
    expect(signed.revision).toBe(71)
  })

  it('signs the revision, so the same src gives new bytes', async () => {
    cache.cacheGet.mockResolvedValue(undefined)
    load()
    const before = await getAssetSignature(params)
    load(71)
    expect((await getAssetSignature(params)).hash).not.toBe(before.hash)
  })

  it('keeps the plain hash of an entity without its own revision', async () => {
    cache.cacheGet.mockResolvedValue(undefined)
    const unloaded = await getAssetSignature(params)
    load()
    expect((await getAssetSignature(params)).hash).toBe(unloaded.hash)
  })

  it('says how old the entry is when the read fails', async () => {
    load(71)
    resolve.mockRejectedValue(new Error('db down'))
    expect((await getAssetSignature(params)).revision).toBe(10)
  })
})
