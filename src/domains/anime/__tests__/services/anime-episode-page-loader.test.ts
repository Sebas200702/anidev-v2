/**
 * Unit tests for the concurrent episode page loader.
 *
 * @module domains/anime/__tests__/services/anime-episode-page-loader
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { getEpisodeForPage, getEpisodes, getAnimeDetails, getAnimeFullByMalId } =
  vi.hoisted(() => ({
    getEpisodeForPage: vi.fn(),
    getEpisodes: vi.fn(),
    getAnimeDetails: vi.fn(),
    getAnimeFullByMalId: vi.fn(),
  }))
vi.mock('@anime/services/anime-episodes/service', () => ({
  animeEpisodesService: { getEpisodeForPage, getEpisodes },
}))
vi.mock('@anime/services/anime', () => ({
  animeService: { getAnimeDetails },
}))
vi.mock('@anime/services/anime-full', () => ({
  animeFullService: { getAnimeFullByMalId },
}))

const { animeNotFound } = await import('@anime/errors')
const { loadEpisodePage } = await import(
  '@anime/services/anime-episodes/page-loader'
)

const input = { malId: 1, episodeNumber: 2 }

beforeEach(() => {
  vi.clearAllMocks()
  getEpisodeForPage.mockResolvedValue({ value: { id: 9, number: 2 } })
  getAnimeDetails.mockResolvedValue({ value: { title: 'A' } })
  getAnimeFullByMalId.mockResolvedValue({ value: { score: 9 } })
  getEpisodes.mockImplementation(async ({ page }: { page: number }) => ({
    value: {
      list:
        page === 1
          ? [{ number: 2 }, { number: 3 }]
          : [{ number: 102 }, { number: 103 }],
      total: 12,
    },
  }))
})

describe('loadEpisodePage', () => {
  it('returns ok with episode, anime and the windowed list', async () => {
    const result = await loadEpisodePage(input)

    expect(result).toEqual({
      kind: 'ok',
      episode: { id: 9, number: 2 },
      anime: { title: 'A' },
      full: { score: 9 },
      episodeWindow: {
        list: [{ number: 2 }, { number: 3 }, { number: 102 }],
        total: 12,
      },
    })
  })

  it('still renders when the full anime record fails', async () => {
    getAnimeFullByMalId.mockRejectedValue(new Error('db down'))
    const result = await loadEpisodePage(input)
    expect(result).toMatchObject({ kind: 'ok', full: null })
  })

  it('reads the following 100 episodes with API-sized pages', async () => {
    await loadEpisodePage({ malId: 1, episodeNumber: 150 })

    expect(getEpisodes.mock.calls.map(([args]) => args)).toEqual([
      { malId: 1, page: 2, limit: 100 },
      { malId: 1, page: 3, limit: 100 },
    ])
  })

  it('is not-found when the anime does not exist', async () => {
    getAnimeDetails.mockRejectedValue(animeNotFound(1))
    await expect(loadEpisodePage(input)).resolves.toEqual({
      kind: 'not-found',
    })
  })

  it('is not-found when the episode fails', async () => {
    getEpisodeForPage.mockRejectedValue(new Error('missing'))
    await expect(loadEpisodePage(input)).resolves.toEqual({
      kind: 'not-found',
    })
  })

  it('rethrows other details failures (baseline surfaced them as errors)', async () => {
    getAnimeDetails.mockRejectedValue(new Error('db down'))
    await expect(loadEpisodePage(input)).rejects.toThrow('db down')
  })

  it('starts episode, details and window without awaiting each other', async () => {
    const never = new Promise(() => {})
    getEpisodeForPage.mockReturnValue(never)
    getAnimeDetails.mockReturnValue(never)
    getEpisodes.mockReturnValue(never)

    void loadEpisodePage(input)
    await Promise.resolve()

    expect(getEpisodeForPage).toHaveBeenCalledTimes(1)
    expect(getAnimeDetails).toHaveBeenCalledTimes(1)
    expect(getEpisodes).toHaveBeenCalled()
  })
})
