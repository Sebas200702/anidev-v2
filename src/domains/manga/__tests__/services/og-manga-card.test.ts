import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost',
  },
}))
const mocks = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  getManga: vi.fn(),
  getGenres: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: mocks.cacheGet,
  cacheSet: vi.fn(),
  cacheDel: vi.fn(),
}))
vi.mock('@manga/repositories/manga-details', () => ({
  mangaDetailsRepository: { getManga: mocks.getManga },
}))
vi.mock('@manga/repositories/manga-taxonomy', () => ({
  mangaTaxonomyRepository: { getGenres: mocks.getGenres },
}))

const { ogMangaCardService } = await import('@manga/services/og-manga-card')

const work = {
  malId: 2,
  title: 'Berserk',
  titleEnglish: 'Berserk',
  type: 'manga',
  status: null,
  year: null,
  chapters: 380,
  volumes: 41,
  score: 9.47,
  scoredBy: 1,
  popularityRank: 1,
  publishedFrom: null,
  publishedTo: null,
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.cacheGet.mockResolvedValue(null)
})

describe('ogMangaCardService.getCard', () => {
  it('costs no query when the page cached the full payload', async () => {
    mocks.cacheGet.mockResolvedValue({ title: 'Berserk' })
    expect(await ogMangaCardService.getCard(2)).toEqual({ title: 'Berserk' })
    expect(mocks.cacheGet).toHaveBeenCalledWith('manga:full:v2:2')
    expect(mocks.getManga).not.toHaveBeenCalled()
  })

  it('reads the work and its genres only, with the page mapper defaults', async () => {
    mocks.getManga.mockResolvedValue(work)
    mocks.getGenres.mockResolvedValue([{ genreId: 1, name: 'Action' }])
    const card = await ogMangaCardService.getCard(2)
    expect(mocks.getGenres).toHaveBeenCalledWith(2)
    expect(card).toMatchObject({
      status: 'Unknown',
      year: 0,
      genres: [{ malId: 1, name: 'Action' }],
      characters: [],
    })
  })

  it('skips the genre query when the card hides genres', async () => {
    mocks.getManga.mockResolvedValue(work)
    const card = await ogMangaCardService.getCard(2, { withGenres: false })
    expect(mocks.getGenres).not.toHaveBeenCalled()
    expect(card.genres).toEqual([])
  })

  it('throws not found for a missing work', async () => {
    mocks.getManga.mockResolvedValue(null)
    await expect(ogMangaCardService.getCard(9)).rejects.toMatchObject({
      code: 'MANGA_NOT_FOUND',
    })
  })
})
