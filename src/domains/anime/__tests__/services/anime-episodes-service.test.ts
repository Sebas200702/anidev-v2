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
vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.computeOnlyStaleCacheModule()
  )
)

const {
  getPage,
  countEpisodes,
  getEpisode,
  getAnime,
  getEpisodePlayback,
  refreshSources,
  refreshInBackground,
  isPlaybackPending,
} = vi.hoisted(() => ({
  getPage: vi.fn(),
  countEpisodes: vi.fn(),
  getEpisode: vi.fn(),
  getAnime: vi.fn(),
  getEpisodePlayback: vi.fn(),
  refreshSources: vi.fn(),
  refreshInBackground: vi.fn(),
  isPlaybackPending: vi.fn(),
}))
vi.mock('@anime/repositories/anime-episodes', () => ({
  animeEpisodesRepository: {
    getEpisodesPage: getPage,
    countEpisodes,
    getEpisodeByNumber: getEpisode,
  },
}))
vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: () => 'http://localhost:4321/media/episode/10/thumbnail',
}))
vi.mock('@anime/repositories/anime', () => ({
  animeRepository: { getAnimeByMalId: getAnime },
}))
vi.mock('../../../streaming/services/streaming', () => ({
  streamingService: { getEpisodePlayback },
}))
vi.mock('../../../streaming/services/source-refresh', () => ({
  sourceRefresher: { refresh: refreshSources, refreshInBackground },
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
    expect(refreshInBackground).toHaveBeenCalledWith({
      malId: 1,
      episodeNumber: 1,
      episodeId: 10,
    })
    expect(getEpisodePlayback).toHaveBeenCalledTimes(1)
  })

  it('never waits for the background refresh when sources exist', async () => {
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback.mockResolvedValue({
      sub: [{ id: 42 }],
      dub: [],
      subtitles: [],
    })
    refreshInBackground.mockReturnValue(new Promise(() => {}))

    const { value } = await animeEpisodesService.getEpisode(1, 1)

    expect(value.playback.sub).toHaveLength(1)
    expect(refreshInBackground).toHaveBeenCalledTimes(1)
    expect(refreshSources).not.toHaveBeenCalled()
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
  it('returns fresh playback and the pending flag without refreshing', async () => {
    getEpisode.mockResolvedValue(row)
    getEpisodePlayback.mockResolvedValue({
      sub: [],
      dub: [],
      subtitles: [],
    })
    isPlaybackPending.mockResolvedValue(true)

    const result = await animeEpisodesService.getEpisodePlayback(1, 1)

    expect(result).toEqual({
      playback: { sub: [], dub: [], subtitles: [], languages: [] },
      pending: true,
    })
    expect(getEpisode).toHaveBeenCalledWith(1, 1)
    expect(getEpisodePlayback).toHaveBeenCalledWith(10)
    expect(refreshSources).not.toHaveBeenCalled()
    expect(refreshInBackground).not.toHaveBeenCalled()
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
