import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mangaLandingService } from '@manga/services/manga-landing'

const repo = vi.hoisted(() => ({
  findReadable: vi.fn(),
  findShelf: vi.fn(),
  findDemographics: vi.fn(),
  findTypes: vi.fn(),
  findRanked: vi.fn(),
  findPairs: vi.fn(),
  findMagazines: vi.fn(),
  findAuthor: vi.fn(),
}))

vi.mock('@manga/services/manga-landing/today', () => ({
  loadTodayChapters: async () => [],
}))
vi.mock('@manga/repositories/manga-landing/repository', () => ({
  mangaLandingRepository: repo,
}))
vi.mock('@manga/cache/manga-landing/cache', () => ({
  mangaLandingCache: { wrap: (_: string, load: () => unknown) => load() },
  mangaTicketCache: { wrap: (_: string, load: () => unknown) => load() },
}))

beforeEach(() => {
  vi.clearAllMocks()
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

  it('stocks a longer shelf than the readable list, each with its first chapter', async () => {
    repo.findShelf.mockResolvedValue([
      { malId: 7, title: 'Berserk', chapterId: 41, chapterNumber: '1.00' },
    ])

    const landing = await mangaLandingService.getLanding()

    expect(repo.findReadable).toHaveBeenCalledWith(6)
    expect(repo.findShelf).toHaveBeenCalledWith(20)
    expect(landing.shelf).toEqual([
      {
        malId: 7,
        title: 'Berserk',
        chapterId: 41,
        chapterNumber: 1,
        imageUrl: expect.stringContaining('/media/manga/7/cover/large'),
      },
    ])
  })

  const magazines = (...names: string[]) =>
    names.map((name, malId) => ({ malId, name, count: 100 - malId }))
  const shown = async (...names: string[]) => {
    repo.findMagazines.mockResolvedValue(magazines(...names))
    const landing = await mangaLandingService.getLanding()
    return landing.magazines.map((magazine) => magazine.name)
  }
  const withLogo = [
    'Ultra Jump',
    'Shounen Gangan',
    'Gangan Joker',
    'good! Afternoon',
    'Comic Yuri Hime',
    'Lezhin Comics Webtoon',
    'Young Magazine (Weekly)',
    'Shounen Champion (Weekly)',
    'Bessatsu Shounen Magazine',
    'Shounen Jump (Weekly)',
  ]

  it('skips a magazine without a logo and keeps the reader order', async () => {
    const tenth = withLogo[0]
    const names = [...withLogo.slice(1), 'No Logo', tenth]

    expect(await shown(...names)).toEqual([...withLogo.slice(1), tenth])
    expect(repo.findMagazines).toHaveBeenCalledWith(30)
  })

  it('fills with the most read without a logo, after those with one', async () => {
    const names = ['No Logo A', 'Ultra Jump', 'No Logo B', 'Gangan Joker']

    expect(await shown(...names)).toEqual([
      'Ultra Jump',
      'Gangan Joker',
      'No Logo A',
      'No Logo B',
    ])
  })

  it('never shows more than 10 magazines', async () => {
    const names = [...withLogo, ...withLogo.slice(0, 3)]

    expect(await shown(...names)).toEqual(names.slice(0, 10))
  })
})

describe('mangaLandingService under concurrency', () => {
  it('builds the landing once for renders that miss together', async () => {
    await Promise.all([
      mangaLandingService.getLanding(),
      mangaLandingService.getLanding(),
    ])

    expect(repo.findReadable).toHaveBeenCalledTimes(1)
  })
})

describe('mangaLandingService.getTicketChapter', () => {
  it('reads one work of the shelf and nothing else', async () => {
    repo.findShelf.mockResolvedValue([
      { malId: 7, title: 'Berserk', chapterId: 41, chapterNumber: '1.00' },
    ])

    expect(await mangaLandingService.getTicketChapter()).toMatchObject({
      malId: 7,
      chapterId: 41,
      chapterNumber: 1,
      imageUrl: expect.stringContaining('/media/manga/7/cover/large'),
    })
    expect(repo.findShelf).toHaveBeenCalledWith(1)
    expect(repo.findReadable).not.toHaveBeenCalled()
    expect(repo.findDemographics).not.toHaveBeenCalled()
  })

  it('has no chapter when nothing can be read', async () => {
    expect(await mangaLandingService.getTicketChapter()).toBeUndefined()
  })
})
