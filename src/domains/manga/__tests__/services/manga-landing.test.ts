import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mangaLandingService } from '@manga/services/manga-landing'

const repo = vi.hoisted(() => ({
  findReadable: vi.fn(),
  findDemographics: vi.fn(),
  findTypes: vi.fn(),
  findRanked: vi.fn(),
  findPairs: vi.fn(),
  findMagazines: vi.fn(),
  findAuthor: vi.fn(),
}))

vi.mock('@manga/repositories/manga-landing/repository', () => ({
  mangaLandingRepository: repo,
}))
vi.mock('@manga/cache/manga-landing/cache', () => ({
  mangaLandingCache: { wrap: (_: string, load: () => unknown) => load() },
}))

beforeEach(() => {
  for (const method of Object.values(repo)) method.mockResolvedValue([])
  repo.findAuthor.mockResolvedValue('Miura, Kentarou')
})

describe('mangaLandingService.getLanding', () => {
  it('keeps the drawn order of reader groups and formats with their covers', async () => {
    repo.findDemographics.mockResolvedValue([
      { name: 'Josei', count: 1, coverIds: null },
      { name: 'Shounen', count: 9, coverIds: [2, 3] },
    ])
    repo.findTypes.mockResolvedValue([
      { name: 'one_shot', count: 2, coverIds: [4] },
      { name: 'manga', count: 8, coverIds: [5] },
    ])

    const landing = await mangaLandingService.getLanding()

    expect(landing.demographics.map((g) => g.name)).toEqual([
      'Shounen',
      'Josei',
    ])
    expect(landing.demographics[0].coverUrls[0]).toContain(
      '/media/manga/2/cover/small'
    )
    expect(landing.demographics[1].coverUrls).toEqual([])
    expect(landing.types.map((g) => g.name)).toEqual(['manga', 'one_shot'])
    expect(landing.types[0].coverUrls[0]).toContain(
      '/media/manga/5/cover/large'
    )
  })

  it('gives every ranked, readable and paired work its cover', async () => {
    const ranked = {
      malId: 7,
      title: 'Berserk',
      type: 'manga',
      status: null,
      year: 1989,
      chapters: null,
      volumes: null,
      score: 9.4,
    }
    repo.findRanked.mockResolvedValue([ranked])
    repo.findReadable.mockResolvedValue([
      { malId: 7, title: 'Berserk', chapters: 3, languages: ['en'] },
    ])
    repo.findPairs.mockResolvedValue([
      { mangaId: 7, mangaTitle: 'B', animeId: 9, animeTitle: 'B' },
    ])

    const landing = await mangaLandingService.getLanding()

    expect(landing.top[0].imageUrl).toContain('/media/manga/7/cover/large')
    expect(landing.top[0].status).toBe('')
    expect(landing.readable[0].imageUrl).toContain('/media/manga/7/cover/small')
    expect(landing.pairs[0].animeImageUrl).toContain(
      '/media/anime/9/poster/large'
    )
    expect(landing.author).toBe('Miura, Kentarou')
    expect(repo.findAuthor).toHaveBeenCalledWith(7)
    expect(repo.findRanked).toHaveBeenCalledWith(8)
    expect(repo.findRanked).toHaveBeenCalledWith(12, 'finished')
  })
})
