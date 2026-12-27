/**
 * Stored logos of a magazine: the page payload, its tab and hero.
 *
 * @module domains/producer/__tests__/services/producer-magazine-media
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildMagazineHeroImage,
  getMagazineTabs,
} from '@producer/utils/magazine-page/helpers'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const cache = await vi.hoisted(() =>
  import('@/test-utils/cache-store-mock').then((m) => m.computeOnlyCacheStore())
)
vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
vi.mock('@lib/cache/cache-store', () => cache.store)

const m = vi.hoisted(() => ({ media: vi.fn(), name: vi.fn() }))
vi.mock('@media/repositories/magazine-media', () => ({
  magazineMediaRepository: { getMediaByMagazineId: m.media },
}))
vi.mock('@producer/repositories/magazine-details', () => ({
  magazineDetailsRepository: {
    getMagazine: vi.fn(async () => ({ name: m.name() })),
  },
}))
vi.mock('@producer/repositories/producer-details', () => ({
  producerDetailsRepository: { getProducer: vi.fn(async () => undefined) },
}))
vi.mock('@producer/repositories/producer-names', () => ({
  producerNamesRepository: { getNames: vi.fn(async () => []) },
}))
vi.mock('@producer/repositories/producer-magazine-stats', () => ({
  producerMagazineStatsRepository: {
    getStatusCounts: vi.fn(async () => [{ status: 'Publishing', series: 1 }]),
    getTopGenres: vi.fn(async () => []),
  },
}))
vi.mock('@producer/services/producer-extras', () => ({
  loadMagazineExtras: vi.fn(async () => ({ facts: {}, links: [] })),
}))
vi.mock('@manga/services/manga-list', () => ({
  mangaListService: {
    getMangaList: vi.fn(async () => ({ value: { list: [], total: 0 } })),
  },
}))
vi.mock('@manga/services/manga-backdrop', () => ({
  mangaBackdropService: {
    getSeriesBackdropUrl: vi.fn(async () => undefined),
  },
}))

const { producerMagazineService } = await import(
  '@producer/services/producer-magazine'
)

const logo = (id: number) => ({
  id,
  mediaType: 'logo',
  src: `https://upload.wikimedia.org/${id}.png`,
  size: null,
  license: null,
  licenseUrl: null,
  author: null,
  filePageUrl: null,
})
const load = async (count: number, name = 'Afternoon') => {
  m.name.mockReturnValue(name)
  m.media.mockResolvedValue(
    Array.from({ length: count }, (_, i) => logo(i + 1))
  )
  return (await producerMagazineService.getMagazinePage(83)).value
}

beforeEach(() => vi.clearAllMocks())

describe('magazine logos', () => {
  it('offers the media tab from one image, never without', async () => {
    expect(getMagazineTabs(await load(0)).map(({ id }) => id)).not.toContain(
      'media'
    )
    expect(getMagazineTabs(await load(1)).at(-1)).toMatchObject({
      id: 'media',
      label: 'Media',
      count: 1,
    })
  })

  it('draws the stored logo on the plate, over the bundled one', async () => {
    const page = await load(1)
    expect(page.logoUrl).toBe('/media/magazine/83/logo?r=2')
    expect(buildMagazineHeroImage(page)).toMatchObject({
      imageUrl: '/media/magazine/83/logo?r=2',
      imageShape: 'logo-art',
    })
  })

  it('falls back to what the page shows without the stored logo', async () => {
    expect(buildMagazineHeroImage(await load(1)).imageFallback).toEqual({
      imageUrl: '/magazines/afternoon.png',
      imageShape: 'logo',
    })
    expect(
      buildMagazineHeroImage(await load(1, 'Young Animal')).imageFallback
    ).toMatchObject({ plate: { name: 'Young Animal' } })
    expect(buildMagazineHeroImage(await load(0)).imageFallback).toBeUndefined()
  })

  it('keeps today’s header without a stored logo', async () => {
    const bundled = await load(0)
    expect(bundled.logoUrl).toBeNull()
    expect(buildMagazineHeroImage(bundled)).toMatchObject({
      imageUrl: '/magazines/afternoon.png',
      imageShape: 'logo',
    })
    expect(
      buildMagazineHeroImage(await load(0, 'Young Animal'))
    ).toHaveProperty('plate')
  })
})
