/**
 * Unit tests for the concurrent episode page loader.
 *
 * @module domains/anime/__tests__/services/anime-episode-page-loader
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { getEpisodeForPage, getEpisodes, getAnimeDetails } = vi.hoisted(() => ({
  getEpisodeForPage: vi.fn(),
  getEpisodes: vi.fn(),
  getAnimeDetails: vi.fn(),
}))
vi.mock('../../services/anime-episodes/service', () => ({
  animeEpisodesService: { getEpisodeForPage, getEpisodes },
}))
vi.mock('../../services/anime', () => ({
  animeService: { getAnimeDetails },
}))

const { animeNotFound } = await import('../../errors')
const { loadEpisodePage } = await import(
  '../../services/anime-episodes/page-loader'
)

const input = { malId: 1, episodeNumber: 2 }

beforeEach(() => {
  vi.clearAllMocks()
  getEpisodeForPage.mockResolvedValue({ value: { id: 9, number: 2 } })
  getAnimeDetails.mockResolvedValue({ value: { title: 'A' } })
  getEpisodes.mockResolvedValue({
    value: { list: [{ number: 2 }, { number: 3 }, { number: 40 }], total: 12 },
  })
})

describe('loadEpisodePage', () => {
  it('returns ok with episode, anime and the windowed list', async () => {
    const result = await loadEpisodePage(input)

    expect(result).toEqual({
      kind: 'ok',
      episode: { id: 9, number: 2 },
      anime: { title: 'A' },
      episodeWindow: { list: [{ number: 2 }, { number: 3 }], total: 12 },
    })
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
