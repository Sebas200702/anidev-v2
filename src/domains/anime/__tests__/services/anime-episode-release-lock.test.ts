/**
 * Playback lock of unreleased episodes (`episode-release-gate` S5).
 *
 * @module domains/anime/__tests__/services/anime-episode-release-lock
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mapErrorToHttp } from '@shared/errors/map-error-to-http'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
  cacheDel: vi.fn(async () => undefined),
}))

const m = vi.hoisted(() => ({
  getEpisode: vi.fn(),
  getReleaseContext: vi.fn(),
  getEpisodePlayback: vi.fn(),
  hasEpisodeSources: vi.fn(),
  refresh: vi.fn(),
  refreshInBackground: vi.fn(),
  startInBackground: vi.fn(),
  poll: vi.fn(),
  refreshIfStale: vi.fn(),
  isPlaybackPending: vi.fn(),
}))
vi.mock('@anime/repositories/anime-episodes', () => ({
  animeEpisodesRepository: {
    getEpisodeByNumber: m.getEpisode,
    getReleaseContext: m.getReleaseContext,
  },
}))
vi.mock('@media/mappers/media-url', () => ({ buildMediaUrl: () => '/thumb' }))
vi.mock('@anime/repositories/anime', () => ({
  animeRepository: { getAnimeByMalId: vi.fn(async () => ({ malId: 1 })) },
}))
vi.mock('@streaming/services/streaming', () => ({
  streamingService: {
    getEpisodePlayback: m.getEpisodePlayback,
    hasEpisodeSources: m.hasEpisodeSources,
  },
}))
vi.mock('@streaming/services/source-refresh', () => ({
  sourceRefresher: {
    refresh: m.refresh,
    refreshInBackground: m.refreshInBackground,
    startInBackground: m.startInBackground,
    poll: m.poll,
    refreshIfStale: m.refreshIfStale,
  },
  isPlaybackPending: m.isPlaybackPending,
}))

const { animeEpisodesService } = await import('@anime/services/anime-episodes')

const row = {
  id: 10,
  animeId: 1,
  number: 12,
  title: 'Twelve',
  synopsis: null,
  duration: null,
  aired: '2026-12-27',
}
const refresher = [
  m.refresh,
  m.refreshInBackground,
  m.startInBackground,
  m.poll,
  m.refreshIfStale,
]

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-26T12:00:00Z'))
  m.getEpisode.mockResolvedValue(row)
  m.getReleaseContext.mockResolvedValue({
    facts: {
      status: 'Currently Airing',
      broadcastDay: 'Sundays',
      broadcastTime: '16:30',
      airedFrom: '2026-10-04',
      airedTo: null,
    },
    dated: [],
  })
  m.getEpisodePlayback.mockResolvedValue({ sub: [], dub: [], subtitles: [] })
  m.hasEpisodeSources.mockResolvedValue(false)
  m.isPlaybackPending.mockResolvedValue(false)
  for (const call of refresher) call.mockResolvedValue(false)
})
afterEach(() => {
  vi.useRealTimers()
})

describe('unreleased episode', () => {
  it.each([
    ['playback', () => animeEpisodesService.getEpisodePlayback(1, 12)],
    ['detail', () => animeEpisodesService.getEpisode(1, 12)],
    ['forced', () => animeEpisodesService.getEpisode(1, 12, { refresh: true })],
  ])('%s is refused without touching the sources', async (_name, call) => {
    const error = await call().catch((thrown: unknown) => thrown)

    expect(mapErrorToHttp(error)).toMatchObject({
      status: 403,
      body: { code: 'EPISODE_NOT_AIRED' },
    })
    for (const touched of [...refresher, m.getEpisodePlayback]) {
      expect(touched).not.toHaveBeenCalled()
    }
  })

  it('still gives the page its metadata, with no refresh', async () => {
    const { value } = await animeEpisodesService.getEpisodeForPage(1, 12)

    expect(value.release?.airsAt).toBe('2026-12-27T07:30:00.000Z')
    for (const touched of refresher) expect(touched).not.toHaveBeenCalled()
  })

  it('unlocks by itself when its time comes', async () => {
    vi.setSystemTime(new Date('2026-12-27T07:30:00Z'))
    m.startInBackground.mockResolvedValue(true)

    const state = await animeEpisodesService.getEpisodePlayback(1, 12)

    expect(state.pending).toBe(true)
    expect(m.startInBackground).toHaveBeenCalledTimes(1)
  })
})
