/**
 * Tests for {@link animeEpisodesService.getEpisodeForPage}: the episode page
 * needs metadata only, the player resolves playback itself on activation.
 *
 * @module domains/anime/__tests__/services/anime-episode-for-page
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
  cacheDel: vi.fn(async () => undefined),
}))

const {
  getEpisode,
  getAnime,
  getEpisodePlayback,
  hasEpisodeSources,
  refreshSources,
  refreshInBackground,
} = vi.hoisted(() => ({
  getEpisode: vi.fn(),
  getAnime: vi.fn(),
  getEpisodePlayback: vi.fn(),
  hasEpisodeSources: vi.fn(),
  refreshSources: vi.fn(),
  refreshInBackground: vi.fn(),
}))
vi.mock('@anime/repositories/anime-episodes', () => ({
  animeEpisodesRepository: {
    getEpisodeByNumber: getEpisode,
    getReleaseContext: vi.fn(async () => undefined),
  },
}))
vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: () => 'http://localhost:4321/media/episode/10/thumbnail',
}))
vi.mock('@anime/repositories/anime', () => ({
  animeRepository: { getAnimeByMalId: getAnime },
}))
vi.mock('@streaming/services/streaming', () => ({
  streamingService: { getEpisodePlayback, hasEpisodeSources },
}))
vi.mock('@streaming/services/source-refresh', () => ({
  sourceRefresher: { refresh: refreshSources, refreshInBackground },
  isPlaybackPending: vi.fn(),
}))

const { animeEpisodesService } = await import('@anime/services/anime-episodes')

const row = {
  id: 10,
  animeId: 1,
  number: 1,
  title: 'Asteroid Blues',
  synopsis: 'Tijuana.',
  duration: '25 min',
  aired: '1998-10-23',
}
const target = { malId: 1, episodeNumber: 1, episodeId: 10 }

beforeEach(() => {
  vi.clearAllMocks()
  getAnime.mockResolvedValue({ malId: 1 })
  getEpisode.mockResolvedValue(row)
  hasEpisodeSources.mockResolvedValue(true)
  refreshSources.mockReturnValue(new Promise(() => {}))
  refreshInBackground.mockReturnValue(new Promise(() => {}))
})

describe('animeEpisodesService.getEpisodeForPage', () => {
  it('returns the metadata without minting signed playback', async () => {
    const { value } = await animeEpisodesService.getEpisodeForPage(1, 1)
    expect(value.synopsis).toBe('Tijuana.')
    expect(value.title).toBe('Asteroid Blues')
    expect(value.playback).toEqual({
      sub: [],
      dub: [],
      subtitles: [],
      languages: [],
    })
    expect(getEpisodePlayback).not.toHaveBeenCalled()
  })

  it('refreshes in the background, behind the cooldown, when sources exist', async () => {
    await animeEpisodesService.getEpisodeForPage(1, 1)
    expect(refreshInBackground).toHaveBeenCalledWith(target)
    expect(refreshSources).not.toHaveBeenCalled()
  })

  it('starts the refresh without waiting for it when the episode has no sources', async () => {
    hasEpisodeSources.mockResolvedValue(false)
    await animeEpisodesService.getEpisodeForPage(1, 1)
    expect(refreshSources).toHaveBeenCalledWith(target)
    expect(refreshInBackground).not.toHaveBeenCalled()
  })

  it('throws when the episode is missing', async () => {
    getEpisode.mockResolvedValue(undefined)
    await expect(animeEpisodesService.getEpisodeForPage(1, 1)).rejects.toThrow()
    expect(refreshSources).not.toHaveBeenCalled()
  })
})
