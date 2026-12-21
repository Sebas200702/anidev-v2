/**
 * Unit tests for the manga image cache store (Dragonfly, fail-open).
 *
 * @module domains/manga/__tests__/cache/manga-image-cache
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))
const redis = vi.hoisted(() => ({ getBuffer: vi.fn(), set: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis }))
const { warn } = vi.hoisted(() => ({ warn: vi.fn() }))
vi.mock('@utils/logger-util', () => ({ logger: { warn } }))

const {
  cacheMangaImage,
  getCachedMangaImage,
  MANGA_IMAGE_CACHE_MAX_BYTES,
  MANGA_IMAGE_CACHE_TTL_SECONDS,
} = await import('@manga/cache/manga-image-cache')

const URL_A = 'https://img.example.com/a/1.webp'
const bytes = Buffer.from([1, 2, 3, 4])

beforeEach(() => vi.clearAllMocks())

describe('manga image cache', () => {
  it('stores type and bytes under a hashed key with a ttl', async () => {
    await cacheMangaImage(URL_A, 'image/webp', bytes)
    const [key, value, mode, ttl] = redis.set.mock.calls[0]
    expect(key).toMatch(/^manga-img:[0-9a-f]{64}$/)
    expect(key).not.toContain('example.com')
    expect(Buffer.isBuffer(value)).toBe(true)
    expect([mode, ttl]).toEqual(['EX', MANGA_IMAGE_CACHE_TTL_SECONDS])
  })

  it('honours a shorter ttl for expiring-url hosts', async () => {
    await cacheMangaImage(URL_A, 'image/webp', bytes, 600)
    expect(redis.set.mock.calls[0][3]).toBe(600)
  })

  it('round-trips what it stored', async () => {
    await cacheMangaImage(URL_A, 'image/webp', bytes)
    redis.getBuffer.mockResolvedValue(redis.set.mock.calls[0][1])
    const hit = await getCachedMangaImage(URL_A)
    expect(hit?.contentType).toBe('image/webp')
    expect(Buffer.compare(hit?.body ?? Buffer.alloc(0), bytes)).toBe(0)
  })

  it('misses when nothing is stored', async () => {
    redis.getBuffer.mockResolvedValue(null)
    expect(await getCachedMangaImage(URL_A)).toBeUndefined()
  })

  it('does not store images over the size cap', async () => {
    await cacheMangaImage(
      URL_A,
      'image/png',
      Buffer.alloc(MANGA_IMAGE_CACHE_MAX_BYTES + 1)
    )
    expect(redis.set).not.toHaveBeenCalled()
  })

  it('fails open on read and write errors', async () => {
    redis.getBuffer.mockRejectedValue(new Error('down'))
    redis.set.mockRejectedValue(new Error('down'))
    expect(await getCachedMangaImage(URL_A)).toBeUndefined()
    await expect(
      cacheMangaImage(URL_A, 'image/png', bytes)
    ).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ err: expect.any(Error) }),
      'Manga image cache read degraded (fail-open)'
    )
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ err: expect.any(Error) }),
      'Manga image cache write degraded (fail-open)'
    )
  })

  it('ignores a corrupt entry instead of serving it', async () => {
    redis.getBuffer.mockResolvedValue(Buffer.from('no-newline-here'))
    expect(await getCachedMangaImage(URL_A)).toBeUndefined()
  })
})
