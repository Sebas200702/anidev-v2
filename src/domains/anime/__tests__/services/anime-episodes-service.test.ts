/**
 * Tests for {@link animeEpisodesService}.
 *
 * @module domains/anime/__tests__/services/anime-episodes-service
 * @remarks
 * Runs the compute pipeline in isolation ({@link withStaleCache} mocked to run `compute`). Covers
 * the D-E3 not-found semantics: the anime existence check runs only when the page total is zero or
 * the episode is missing, and decides between `ANIME_NOT_FOUND` and `EPISODE_NOT_FOUND`.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorCodes } from '@shared/errors/codes'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
  cacheDel: vi.fn(async () => undefined),
}))

const {
  getPage,
  countEpisodes,
  getEpisode,
  getAnime,
  getEpisodePlayback,
  refreshSources,
  refreshInBackground,
  startInBackground,
  pollSources,
  refreshIfStale,
  isPlaybackPending,
  hasEpisodeSources,
} = vi.hoisted(() => ({
  getPage: vi.fn(),
  countEpisodes: vi.fn(),
  getEpisode: vi.fn(),
  getAnime: vi.fn(),
  getEpisodePlayback: vi.fn(),
  refreshSources: vi.fn(),
  refreshInBackground: vi.fn(),
  startInBackground: vi.fn(),
  pollSources: vi.fn(),
  refreshIfStale: vi.fn(),
  isPlaybackPending: vi.fn(),
  hasEpisodeSources: vi.fn(),
}))
vi.mock('@anime/repositories/anime-episodes', () => ({
  animeEpisodesRepository: {
    getEpisodesPage: getPage,
    countEpisodes,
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
  sourceRefresher: {
    refresh: refreshSources,
    refreshInBackground,
    startInBackground,
    poll: pollSources,
    refreshIfStale,
  },
  isPlaybackPending,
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
const input = { malId: 1, page: 1, limit: 24 }

beforeEach(() => {
  vi.clearAllMocks()
  getAnime.mockResolvedValue({ malId: 1 })
  getEpisodePlayback.mockResolvedValue({ sub: [], dub: [], subtitles: [] })
  refreshSources.mockResolvedValue(false)
  refreshInBackground.mockResolvedValue(false)
  isPlaybackPending.mockResolvedValue(false)
  hasEpisodeSources.mockResolvedValue(true)
  refreshIfStale.mockResolvedValue(false)
})

describe('animeEpisodesService.getEpisodes', () => {
  it('maps the page and returns the total after the anime floor check', async () => {
    getPage.mockResolvedValue([row])
    countEpisodes.mockResolvedValue(26)

    const { value } = await animeEpisodesService.getEpisodes(input)

    expect(getPage).toHaveBeenCalledWith(input)
    expect(value.total).toBe(26)
    expect(value.list).toEqual([
      expect.objectContaining({ id: 10, number: 1, title: 'Asteroid Blues' }),
    ])
    expect(getAnime).toHaveBeenCalledWith(1)
  })

  it('returns an empty page for an existing anime with no episodes', async () => {
    getPage.mockResolvedValue([])
    countEpisodes.mockResolvedValue(0)
    getAnime.mockResolvedValue({ malId: 1 })

    const { value } = await animeEpisodesService.getEpisodes(input)

    expect(value).toEqual({ list: [], total: 0 })
  })

  it('skips the anime lookup when the caller already resolved the anime', async () => {
    getPage.mockResolvedValue([])
    countEpisodes.mockResolvedValue(0)

    await animeEpisodesService.getEpisodes({ ...input, animeKnown: true })

    expect(getAnime).not.toHaveBeenCalled()
    expect(getPage).toHaveBeenCalledWith(input)
  })

  it('throws ANIME_NOT_FOUND when the anime does not exist', async () => {
    getPage.mockResolvedValue([])
    countEpisodes.mockResolvedValue(0)
    getAnime.mockResolvedValue(undefined)

    await expect(animeEpisodesService.getEpisodes(input)).rejects.toMatchObject(
      { code: ErrorCodes.ANIME_NOT_FOUND }
    )
  })
})

describe('animeEpisodesService.getEpisode', () => {
  it('maps the episode with its synopsis and attaches fresh per-request playback', async () => {
    const playback = {
      sub: [
        {
          id: 42,
          provider: 'sun',
          serverName: 'VidSrc',
          format: 'hls',
          quality: '1080p',
          priority: 10,
          url: `/api/stream/42/1700086400/${'a'.repeat(64)}`,
          audioLanguage: 'ja',
          subtitleType: 'none',
          hardsubLanguage: null,
          hasSubtitles: false,
        },
      ],
      dub: [],
      subtitles: [],
    }
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback.mockResolvedValue(playback)

    const { value } = await animeEpisodesService.getEpisode(1, 1)

    expect(getEpisode).toHaveBeenCalledWith(1, 1)
    expect(value.synopsis).toBe('Tijuana.')
    expect(value.playback).toEqual({
      ...playback,
      languages: [
        { kind: 'sub', language: 'ja', label: '日本語', sources: [42] },
      ],
    })
    expect(getAnime).toHaveBeenCalledWith(1)
    expect(getEpisodePlayback).toHaveBeenCalledWith(10)
    expect(refreshInBackground).not.toHaveBeenCalled()
    expect(refreshSources).not.toHaveBeenCalled()
    expect(getEpisodePlayback).toHaveBeenCalledTimes(1)
  })

  it('serves cached sources without asking the scraper again', async () => {
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback.mockResolvedValue({
      sub: [{ id: 42 }],
      dub: [],
      subtitles: [],
    })

    const { value } = await animeEpisodesService.getEpisode(1, 1)

    expect(value.playback.sub).toHaveLength(1)
    expect(refreshInBackground).not.toHaveBeenCalled()
    expect(refreshSources).not.toHaveBeenCalled()
    expect(pollSources).not.toHaveBeenCalled()
  })

  it('renews an aging entry silently without delaying or failing the response', async () => {
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback.mockResolvedValue({
      sub: [{ id: 42 }],
      dub: [],
      subtitles: [],
    })
    refreshIfStale.mockReturnValue(new Promise(() => {}))

    const { value } = await animeEpisodesService.getEpisode(1, 1)

    expect(refreshIfStale).toHaveBeenCalledWith({
      malId: 1,
      episodeNumber: 1,
      episodeId: 10,
    })
    expect(value.playback.sub).toHaveLength(1)
  })

  it('ignores a failing silent renewal', async () => {
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback.mockResolvedValue({
      sub: [{ id: 42 }],
      dub: [],
      subtitles: [],
    })
    refreshIfStale.mockRejectedValue(new Error('scraper down'))

    await expect(animeEpisodesService.getEpisode(1, 1)).resolves.toBeDefined()
  })

  it('triggers lazy-refresh when playback has no sub or dub sources and re-fetches on resolve', async () => {
    const refreshedPlayback = {
      sub: [
        {
          id: 99,
          provider: 'bee',
          serverName: 'MegaPlay',
          format: 'hls',
          quality: '1080p',
          priority: 1,
          url: `/api/stream/99/1700086400/${'b'.repeat(64)}`,
          audioLanguage: 'ja',
          subtitleType: 'none',
          hardsubLanguage: null,
          hasSubtitles: false,
        },
      ],
      dub: [],
      subtitles: [],
    }
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback
      .mockResolvedValueOnce({ sub: [], dub: [], subtitles: [] })
      .mockResolvedValueOnce(refreshedPlayback)
    refreshSources.mockResolvedValue(true)

    const { value } = await animeEpisodesService.getEpisode(1, 1)

    expect(refreshSources).toHaveBeenCalledWith({
      malId: 1,
      episodeNumber: 1,
      episodeId: 10,
    })
    expect(getEpisodePlayback).toHaveBeenCalledTimes(2)
    expect(value.playback).toMatchObject(refreshedPlayback)
  })

  it('forces provider refresh when options.refresh is true even if sources already exist', async () => {
    const existingPlayback = {
      sub: [
        {
          id: 42,
          provider: 'sun',
          serverName: 'VidSrc',
          format: 'hls',
          quality: '1080p',
          priority: 10,
          url: `/api/stream/42/1700086400/${'a'.repeat(64)}`,
          audioLanguage: 'ja',
          subtitleType: 'none',
          hardsubLanguage: null,
          hasSubtitles: false,
        },
      ],
      dub: [],
      subtitles: [],
    }
    const refreshedPlayback = {
      sub: [
        {
          id: 43,
          provider: 'bee',
          serverName: 'MegaPlay',
          format: 'hls',
          quality: '1080p',
          priority: 1,
          url: `/api/stream/43/1700086400/${'c'.repeat(64)}`,
          audioLanguage: 'ja',
          subtitleType: 'none',
          hardsubLanguage: null,
          hasSubtitles: false,
        },
      ],
      dub: [],
      subtitles: [],
    }
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback
      .mockResolvedValueOnce(existingPlayback)
      .mockResolvedValueOnce(refreshedPlayback)
    refreshSources.mockResolvedValue(true)

    const { value } = await animeEpisodesService.getEpisode(1, 1, {
      refresh: true,
    })

    expect(refreshSources).toHaveBeenCalledWith({
      malId: 1,
      episodeNumber: 1,
      episodeId: 10,
    })
    expect(getEpisodePlayback).toHaveBeenCalledTimes(2)
    expect(value.playback).toMatchObject(refreshedPlayback)
  })

  it('stops waiting for the lazy refresh after 6s and flags playback pending', async () => {
    vi.useFakeTimers()
    getEpisode.mockResolvedValue(row)
    refreshSources.mockReturnValue(new Promise(() => {}))

    const result = animeEpisodesService.getEpisode(1, 1)
    await vi.advanceTimersByTimeAsync(5999)
    let settled = false
    void result.then(() => {
      settled = true
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)

    const { value } = await result
    expect(value.playbackPending).toBe(true)
    expect(getEpisodePlayback).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('reports playbackPending when the refresher flags an incomplete resolve', async () => {
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback
      .mockResolvedValueOnce({ sub: [], dub: [], subtitles: [] })
      .mockResolvedValueOnce({ sub: [{ id: 5 }], dub: [], subtitles: [] })
    refreshSources.mockResolvedValue(true)
    isPlaybackPending.mockResolvedValue(true)

    const { value } = await animeEpisodesService.getEpisode(1, 1)

    expect(value.playbackPending).toBe(true)
    expect(isPlaybackPending).toHaveBeenCalledWith(10)
    expect(getEpisodePlayback).toHaveBeenCalledTimes(2)
  })

  it('is not pending after a complete refresh', async () => {
    getEpisode.mockResolvedValue(row)
    refreshSources.mockResolvedValue(true)

    const { value } = await animeEpisodesService.getEpisode(1, 1)

    expect(value.playbackPending).toBe(false)
  })

  it('does not re-query playback when the refresh resolved nothing', async () => {
    getEpisode.mockResolvedValue(row)
    refreshSources.mockResolvedValue(false)

    await animeEpisodesService.getEpisode(1, 1)

    expect(getEpisodePlayback).toHaveBeenCalledTimes(1)
  })

  it('throws EPISODE_NOT_FOUND when the anime exists without minting playback', async () => {
    getEpisode.mockResolvedValue(undefined)
    getAnime.mockResolvedValue({ malId: 1 })

    await expect(animeEpisodesService.getEpisode(1, 99)).rejects.toMatchObject({
      code: ErrorCodes.EPISODE_NOT_FOUND,
    })
    expect(getEpisodePlayback).not.toHaveBeenCalled()
  })

  it('throws ANIME_NOT_FOUND when the anime is missing without minting playback', async () => {
    getEpisode.mockResolvedValue(undefined)
    getAnime.mockResolvedValue(undefined)

    await expect(animeEpisodesService.getEpisode(2, 1)).rejects.toMatchObject({
      code: ErrorCodes.ANIME_NOT_FOUND,
    })
    expect(getEpisodePlayback).not.toHaveBeenCalled()
  })
})

describe('animeEpisodesService.getEpisodePlayback', () => {
  it('returns the cached playback without asking the scraper when nothing is pending', async () => {
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback.mockResolvedValue({
      sub: [],
      dub: [],
      subtitles: [],
    })
    isPlaybackPending.mockResolvedValue(false)

    const result = await animeEpisodesService.getEpisodePlayback(1, 1)

    expect(result).toEqual({
      playback: { sub: [], dub: [], subtitles: [], languages: [] },
      pending: false,
    })
    expect(getEpisode).toHaveBeenCalledWith(1, 1)
    expect(getEpisodePlayback).toHaveBeenCalledWith(10)
    expect(pollSources).not.toHaveBeenCalled()
    expect(refreshSources).not.toHaveBeenCalled()
    expect(refreshInBackground).not.toHaveBeenCalled()
  })

  it('follows the scraper while providers are pending and reads the updated cache', async () => {
    getEpisode.mockResolvedValue(row)
    isPlaybackPending.mockResolvedValueOnce(true).mockResolvedValueOnce(false)
    pollSources.mockResolvedValue(true)
    getEpisodePlayback.mockResolvedValue({
      sub: [{ id: 42 }],
      dub: [],
      subtitles: [],
    })

    const result = await animeEpisodesService.getEpisodePlayback(1, 1)

    expect(pollSources).toHaveBeenCalledWith({
      malId: 1,
      episodeNumber: 1,
      episodeId: 10,
    })
    expect(result.pending).toBe(false)
    expect(result.playback.sub).toHaveLength(1)
    expect(refreshSources).not.toHaveBeenCalled()
  })

  it('stays pending and answers with what it has when the scraper is slow', async () => {
    vi.useFakeTimers()
    try {
      getEpisode.mockResolvedValue(row)
      isPlaybackPending.mockResolvedValue(true)
      pollSources.mockReturnValue(new Promise(() => {}))
      getEpisodePlayback.mockResolvedValue({ sub: [], dub: [], subtitles: [] })

      const pending = animeEpisodesService.getEpisodePlayback(1, 1)
      await vi.advanceTimersByTimeAsync(6_001)
      const result = await pending

      expect(result.pending).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  it('throws EPISODE_NOT_FOUND when the anime exists without the episode', async () => {
    getEpisode.mockResolvedValue(undefined)

    await expect(
      animeEpisodesService.getEpisodePlayback(1, 99)
    ).rejects.toMatchObject({ code: ErrorCodes.EPISODE_NOT_FOUND })
  })

  it('throws ANIME_NOT_FOUND when the anime is missing', async () => {
    getEpisode.mockResolvedValue(undefined)
    getAnime.mockResolvedValue(undefined)

    await expect(
      animeEpisodesService.getEpisodePlayback(2, 1)
    ).rejects.toMatchObject({ code: ErrorCodes.ANIME_NOT_FOUND })
  })
})

describe('animeEpisodesService.getEpisodePlayback — resolve trigger', () => {
  const target = { malId: 1, episodeNumber: 1, episodeId: 10 }

  beforeEach(() => {
    getEpisode.mockResolvedValue(row)
    hasEpisodeSources.mockResolvedValue(false)
  })

  it('starts a resolve without waiting and answers pending when sources are missing', async () => {
    startInBackground.mockResolvedValue(true)

    const result = await animeEpisodesService.getEpisodePlayback(1, 1)

    expect(startInBackground).toHaveBeenCalledTimes(1)
    expect(startInBackground).toHaveBeenCalledWith(target)
    expect(result.pending).toBe(true)
    expect(result.playback.sub).toEqual([])
  })

  it('answers empty and not pending when the cooldown blocks the resolve', async () => {
    startInBackground.mockResolvedValue(false)

    const result = await animeEpisodesService.getEpisodePlayback(1, 1)

    expect(startInBackground).toHaveBeenCalledTimes(1)
    expect(result.pending).toBe(false)
    expect(result.playback.sub).toEqual([])
  })

  it('does not start a resolve when sources exist', async () => {
    hasEpisodeSources.mockResolvedValue(true)

    await animeEpisodesService.getEpisodePlayback(1, 1)

    expect(startInBackground).not.toHaveBeenCalled()
  })

  it('keeps the poll path and starts no resolve while pending', async () => {
    isPlaybackPending.mockResolvedValue(true)
    pollSources.mockResolvedValue(true)

    await animeEpisodesService.getEpisodePlayback(1, 1)

    expect(pollSources).toHaveBeenCalledTimes(1)
    expect(startInBackground).not.toHaveBeenCalled()
  })

  it('still resolves when the refresh rejects', async () => {
    startInBackground.mockRejectedValue(new Error('scraper down'))

    const result = await animeEpisodesService.getEpisodePlayback(1, 1)

    expect(result.pending).toBe(false)
  })
})

describe('animeEpisodesService — parental floor', () => {
  it('hides the episodes of an adult anime even when rows exist', async () => {
    getPage.mockResolvedValue([row])
    countEpisodes.mockResolvedValue(26)
    getAnime.mockResolvedValue(undefined)

    await expect(
      animeEpisodesService.getEpisodes({ malId: 1, page: 1, limit: 24 })
    ).rejects.toMatchObject({ code: ErrorCodes.ANIME_NOT_FOUND })
  })

  it('hides one episode of an adult anime', async () => {
    getEpisode.mockResolvedValue(row)
    getAnime.mockResolvedValue(undefined)

    await expect(animeEpisodesService.getEpisode(1, 1)).rejects.toMatchObject({
      code: ErrorCodes.ANIME_NOT_FOUND,
    })
  })
})

describe('episode order', () => {
  it('asks the repository for the newest first only when chosen', async () => {
    getPage.mockResolvedValue([row])
    countEpisodes.mockResolvedValue(1)
    await animeEpisodesService.getEpisodes({ ...input, order: 'newest' })
    expect(getPage).toHaveBeenCalledWith({ ...input, order: 'newest' })
  })
})
