/** Specs of the TV anime loader. */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getAnimeDetails, getBackdropUrl, getEpisodes } = vi.hoisted(() => ({
  getAnimeDetails: vi.fn(),
  getBackdropUrl: vi.fn(),
  getEpisodes: vi.fn(),
}))
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@anime/services/anime', () => ({ animeService: { getAnimeDetails } }))
vi.mock('@anime/services/anime-backdrop', () => ({
  animeBackdropService: { getBackdropUrl },
}))
vi.mock('@anime/services/anime-episodes', () => ({
  animeEpisodesService: { getEpisodes },
}))

const { AnimeNotFoundError } = await import('@anime/errors')
const { tvAnimeService } = await import('@tv/services/tv-anime')

beforeEach(() => {
  getAnimeDetails.mockResolvedValue({ value: { malId: 1, title: 'Bebop' } })
  getBackdropUrl.mockResolvedValue('/media/anime/1/background')
  getEpisodes.mockResolvedValue({ value: { list: [{ number: 1 }], total: 50 } })
})

describe('tvAnimeService.getAnime', () => {
  it('splits a long series in ranges of 24', async () => {
    const result = await tvAnimeService.getAnime(1, 2)
    expect(result).toMatchObject({ kind: 'ok', page: 2, pageCount: 3 })
  })

  it('falls back to the last range when asked past the end', async () => {
    const result = await tvAnimeService.getAnime(1, 9)
    expect(result).toMatchObject({ page: 3 })
    expect(getEpisodes).toHaveBeenLastCalledWith({
      malId: 1,
      page: 3,
      limit: 24,
    })
  })

  it('reports a missing anime and lets other failures through', async () => {
    getAnimeDetails.mockRejectedValueOnce(new AnimeNotFoundError(1))
    expect(await tvAnimeService.getAnime(1)).toEqual({ kind: 'not-found' })
    getAnimeDetails.mockRejectedValueOnce(new Error('db'))
    await expect(tvAnimeService.getAnime(1)).rejects.toThrow('db')
  })
})
