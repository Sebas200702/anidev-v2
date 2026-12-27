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
  anime: vi.fn(),
  manga: vi.fn(),
  studio: vi.fn(),
  fullAnime: vi.fn(),
  fullManga: vi.fn(),
  fullStudio: vi.fn(),
}))
vi.mock('@anime/services/og-anime-card', () => ({
  ogAnimeCardService: { getCard: mocks.anime },
}))
vi.mock('@manga/services/og-manga-card', () => ({
  ogMangaCardService: { getCard: mocks.manga },
}))
vi.mock('@producer/services/og-studio-card', () => ({
  ogStudioCardService: { getCard: mocks.studio },
}))
vi.mock('@anime/services/anime-full', () => ({
  animeFullService: { getAnimeFullByMalId: mocks.fullAnime },
}))
vi.mock('@manga/services/manga-full', () => ({
  mangaFullService: { getMangaFullByMalId: mocks.fullManga },
}))
vi.mock('@producer/services/producer-studio', () => ({
  producerStudioService: { getStudioPage: mocks.fullStudio },
}))
vi.mock('@producer/services/producer-magazine', () => ({
  producerMagazineService: { getMagazinePage: vi.fn() },
}))

const { loadAnimeSource, loadMangaSource } = await import(
  '@seo/services/og-image/loaders/catalog'
)
const { loadStudioSource } = await import(
  '@seo/services/og-image/loaders/producer'
)
const { OgNotFoundError } = await import('@seo/services/og-image')

const animeCard = {
  title: 'Cowboy Bebop',
  type: 'TV',
  status: 'Finished Airing',
  season: 'spring',
  year: 1998,
  episodes: 26,
  score: 8.75,
  rank: 41,
  rating: 'R - 17+ (violence & profanity)',
  source: 'Original',
  genres: ['Action', 'Sci-Fi', 'Drama', 'Mystery'],
  studios: ['Sunrise'],
}

beforeEach(() => vi.clearAllMocks())

describe('loadAnimeSource', () => {
  it('reads the narrow card, never the full payload', async () => {
    mocks.anime.mockResolvedValue(animeCard)
    const source = await loadAnimeSource(1)
    expect(mocks.anime).toHaveBeenCalledWith(1, { withMusic: false })
    expect(mocks.fullAnime).not.toHaveBeenCalled()
    expect(source.title).toBe('Cowboy Bebop')
    expect(source.facts).toEqual(['26 episodes', 'Sunrise', 'Original'])
    expect(source.genres).toEqual(['Action', 'Sci-Fi', 'Drama'])
    expect(source.stat).toMatchObject({ value: '8.75', note: 'Rank #41' })
    expect(source.unsafe).toBe(false)
  })

  it('asks for the music themes only on the music tab', async () => {
    mocks.anime.mockResolvedValue({
      ...animeCard,
      music: {
        openings: [
          {
            order: 1,
            title: 'Tank!',
            type: 'opening',
            artists: [{ name: 'The Seatbelts' }],
            streams: [],
          },
        ],
        endings: [],
      },
    })
    const source = await loadAnimeSource(1, 'music')
    expect(mocks.anime).toHaveBeenCalledWith(1, { withMusic: true })
    expect(source.stats).toMatchObject({ openings: 1, endings: 0 })
    expect(source.songs).toEqual([
      { badge: 'OP', title: 'Tank!', artist: 'The Seatbelts' },
    ])
  })

  it('maps a missing anime to OgNotFoundError', async () => {
    mocks.anime.mockRejectedValue(new Error('missing'))
    await expect(loadAnimeSource(9)).rejects.toBeInstanceOf(OgNotFoundError)
  })
})

describe('loadMangaSource', () => {
  it('reads the narrow card and skips genres on a tab', async () => {
    mocks.manga.mockResolvedValue({
      title: 'Berserk',
      titleEnglish: 'Berserk',
      type: 'manga',
      year: 1989,
      status: 'Publishing',
      chapters: 380,
      volumes: 41,
      score: 9.47,
      scoredBy: 1000,
      popularityRank: 1,
      genres: [{ name: 'Action' }],
    })
    const source = await loadMangaSource(2, 'characters')
    expect(mocks.manga).toHaveBeenCalledWith(2, { withGenres: false })
    expect(mocks.fullManga).not.toHaveBeenCalled()
    expect(source.facts).toEqual(['380 chapters', '41 volumes'])
    await loadMangaSource(2)
    expect(mocks.manga).toHaveBeenLastCalledWith(2, { withGenres: true })
  })
})

describe('loadStudioSource', () => {
  it('reads the narrow studio card, never the full page', async () => {
    mocks.studio.mockResolvedValue({
      malId: 1,
      name: 'Pierrot',
      established: 'May 1979',
      logoUrl: '/media/studio/1/logo',
      summary: { anime: 291, avgScore: 6.824 },
      popular: [],
    })
    const source = await loadStudioSource(1)
    expect(mocks.studio).toHaveBeenCalledWith(1)
    expect(mocks.fullStudio).not.toHaveBeenCalled()
    expect(source.posterUrl).toBe('/media/studio/1/logo')
    expect(source.shape).toBe('logo-art')
  })
})
