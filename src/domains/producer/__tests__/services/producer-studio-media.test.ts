/**
 * Stored logos of a studio: the page payload, its tab and Overview preview.
 *
 * @module domains/producer/__tests__/services/producer-studio-media
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { untag } from '@media/__tests__/support/untag'
import { getMediaSectionProps } from '@people/components/media-section/helpers'
import { getStudioTabs } from '@producer/utils/studio-page/helpers'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const cache = await vi.hoisted(() =>
  import('@/test-utils/cache-store-mock').then((m) => m.computeOnlyCacheStore())
)
vi.mock('@lib/cache/cache-primitives', () => cache.primitives)
vi.mock('@lib/cache/cache-store', () => cache.store)

const m = vi.hoisted(() => ({ media: vi.fn() }))
vi.mock('@media/repositories/producer-media', () => ({
  producerMediaRepository: { getMediaByEntityAndType: m.media },
}))
vi.mock('@producer/repositories/producer-details', () => ({
  producerDetailsRepository: {
    getProducer: vi.fn(async () => ({ established: null, about: null })),
    getLinks: vi.fn(async () => []),
  },
}))
vi.mock('@producer/repositories/producer-facts', () => ({
  producerFactsRepository: {
    getFacts: vi.fn(async () => []),
    getExternalIds: vi.fn(async () => []),
  },
}))
vi.mock('@producer/repositories/producer-names', () => ({
  producerNamesRepository: {
    getNames: vi.fn(async () => [{ title: 'Bones', type: 'Default' }]),
  },
}))
vi.mock('@producer/repositories/producer-studio-stats', () => ({
  producerStudioStatsRepository: {
    getSummary: vi.fn(async () => ({ anime: 1 })),
    getAnimePerYear: vi.fn(async () => []),
    getTopGenres: vi.fn(async () => []),
  },
}))
vi.mock('@anime/services/anime-list', () => ({
  animeListService: {
    getAnimeList: vi.fn(async () => ({ value: { list: [] } })),
  },
}))
vi.mock('@anime/services/anime-backdrop', () => ({
  animeBackdropService: { getBackdropUrl: vi.fn(async () => undefined) },
}))

const { producerStudioService } = await import(
  '@producer/services/producer-studio'
)

const MAL = 'https://cdn.myanimelist.net/s/common/company_logos'
const logo = (id: number, src: string) => ({
  id,
  mediaType: 'logo',
  src,
  size: null,
})
const load = async (rows: ReturnType<typeof logo>[]) => {
  m.media.mockResolvedValue(rows)
  return (await producerStudioService.getStudioPage(4)).value
}
const tabOf = async (count: number) => {
  const page = await load(
    Array.from({ length: count }, (_, i) => logo(i + 1, `${MAL}/${i}.png`))
  )
  return getStudioTabs(page).find(({ id }) => id === 'media')
}

beforeEach(() => vi.clearAllMocks())

describe('studio logos', () => {
  it('reads the logo rows of the studio', async () => {
    await load([])
    expect(m.media).toHaveBeenCalledWith({ producerId: 4, mediaType: 'logo' })
  })

  it('keeps priority order, numbered as /media resolves it', async () => {
    const { media, logoUrl } = await load([
      logo(9, `${MAL}/b.png`),
      logo(2, `${MAL}/a.png`),
    ])
    const base = '/media/studio/4/logo/default'
    expect(untag(media.map(({ url }) => url))).toEqual([
      `${base}/1?source=myanimelist&r=2`,
      `${base}/2?source=myanimelist&r=2`,
    ])
    expect(logoUrl).toContain('/media/studio/4/logo?r=2')
  })

  it('shows variants of one picture, and an identical URL only once', async () => {
    const { media } = await load([
      logo(1, `${MAL}/a.png`),
      logo(2, `${MAL}/a.png?s=1`),
      logo(3, `${MAL}/a.png`),
    ])
    expect(media.map(({ id }) => id)).toEqual([1, 2])
  })

  it('drops provider placeholders', async () => {
    const { media } = await load([
      logo(1, 'https://cdn.myanimelist.net/images/apple-touch-icon-256.png'),
    ])
    expect(media).toEqual([])
  })

  it('has no logo URL without rows', async () => {
    expect((await load([])).logoUrl).toBeNull()
  })

  it('offers the media tab from one image, never without', async () => {
    expect(await tabOf(0)).toBeUndefined()
    expect(await tabOf(1)).toMatchObject({ label: 'Media', count: 1 })
  })

  it('previews on Overview from two images', async () => {
    const one = await load([logo(1, `${MAL}/a.png`)])
    const two = await load([logo(1, `${MAL}/a.png`), logo(2, `${MAL}/b.png`)])
    expect(getMediaSectionProps('overview', one.media, '/m')).toBeUndefined()
    expect(getMediaSectionProps('overview', two.media, '/m')).toMatchObject({
      viewAllHref: '/m',
    })
  })
})
