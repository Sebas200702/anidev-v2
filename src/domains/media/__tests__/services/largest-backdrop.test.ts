/**
 * Unit tests for {@link fetchLargestBackdrop}: the preferred background is
 * the highest-resolution variant, found by path when TVDB's URL tells it
 * and by measuring the first few variants otherwise.
 *
 * @module domains/media/__tests__/services/largest-backdrop
 */
import sharp from 'sharp'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'

vi.mock('@lib/cache', () => ({ cacheGet: vi.fn(), cacheSet: vi.fn() }))

const { fetchLargestBackdrop } = await import(
  '@media/services/largest-backdrop'
)

const FANART = 'https://artworks.thetvdb.com/banners/fanart/original'
const V4 = 'https://artworks.thetvdb.com/banners/v4/series/1/backgrounds'

const asset = (src: string) => ({
  id: 1,
  mediaType: 'background',
  src,
  size: 'default',
})
const missing = () =>
  new InfraError('EXTERNAL_API_ERROR', 'gone', { status: 404 })

const images = new Map<string, Buffer>()
const image = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: '#123456' },
  })
    .png()
    .toBuffer()

beforeAll(async () => {
  images.set('small', await image(32, 18))
  images.set('large', await image(48, 27))
})

const bufferFor = (src: string) => {
  const size = src.includes('large') ? 'large' : 'small'
  return images.get(size) as Buffer
}

describe('fetchLargestBackdrop', () => {
  it('takes a v4/series variant without fetching the others', async () => {
    const fetchBuffer = vi.fn(async (src: string) => bufferFor(src))
    const result = await fetchLargestBackdrop(
      [asset(`${FANART}/1-small.jpg`), asset(`${V4}/large.jpg`)],
      fetchBuffer
    )
    expect(result?.asset.src).toBe(`${V4}/large.jpg`)
    expect(fetchBuffer).toHaveBeenCalledOnce()
  })

  it('measures the first variants and serves the largest one', async () => {
    const result = await fetchLargestBackdrop(
      [
        asset(`${FANART}/1-small.jpg`),
        asset(`${FANART}/2-large.jpg`),
        asset(`${FANART}/3-small.jpg`),
      ],
      async (src) => bufferFor(src)
    )
    expect(result?.asset.src).toBe(`${FANART}/2-large.jpg`)
  })

  it('keeps the first variant when they are all the same size', async () => {
    const result = await fetchLargestBackdrop(
      [asset(`${FANART}/1-small.jpg`), asset(`${FANART}/2-small.jpg`)],
      async (src) => bufferFor(src)
    )
    expect(result?.asset.src).toBe(`${FANART}/1-small.jpg`)
  })

  it('skips variants that are gone upstream', async () => {
    const result = await fetchLargestBackdrop(
      [asset(`${FANART}/1-large.jpg`), asset(`${FANART}/2-small.jpg`)],
      async (src) => {
        if (src.includes('large')) throw missing()
        return bufferFor(src)
      }
    )
    expect(result?.asset.src).toBe(`${FANART}/2-small.jpg`)
  })

  it('rethrows an outage when no variant could be fetched', async () => {
    const outage = new InfraError('EXTERNAL_API_ERROR', 'down', { status: 502 })
    await expect(
      fetchLargestBackdrop([asset(`${FANART}/1-small.jpg`)], async () => {
        throw outage
      })
    ).rejects.toBe(outage)
  })

  it('marks a pick made while a variant was down', async () => {
    const result = await fetchLargestBackdrop(
      [asset(`${FANART}/1-large.jpg`), asset(`${FANART}/2-small.jpg`)],
      async (src) => {
        if (src.includes('large')) throw new Error('timeout')
        return bufferFor(src)
      }
    )
    expect(result).toMatchObject({ isAfterOutage: true })
  })
})
