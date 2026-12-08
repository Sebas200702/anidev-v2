/**
 * Integration test for stale-serve adoption in the anime-music service.
 *
 * @module domains/music/__tests__/services/anime-music-service-stale
 * @remarks
 * Verifies the graceful-degradation contract end-to-end through
 * {@link getMusicByAnimeId}: DB down with a `:stale` snapshot → stale serve;
 * DB down without a snapshot → rethrow; cache hit skips the repository;
 * successful compute writes both keys with the expected TTLs.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dbError } from '@shared/errors/db-errors'
import { ErrorCodes } from '@shared/errors/codes'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    SENTRY_DSN: undefined,
    LOG_LEVEL: 'silent',
  },
}))

const { getMock, setMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  setMock: vi.fn(),
}))

vi.mock('@lib/cache/client', () => ({
  redis: {
    get: getMock,
    set: setMock,
  },
}))

const { findMusicByAnimeIdMock } = vi.hoisted(() => ({
  findMusicByAnimeIdMock: vi.fn(),
}))

vi.mock('@music/repositories/anime-music', () => ({
  animeMusicRepository: {
    findMusicByAnimeId: findMusicByAnimeIdMock,
  },
}))

const { findArtistsByMusicIdsMock } = vi.hoisted(() => ({
  findArtistsByMusicIdsMock: vi.fn(),
}))

vi.mock('@music/repositories/music-relation', () => ({
  musicRelationRepository: {
    findArtistsByMusicIds: findArtistsByMusicIdsMock,
  },
}))

const { findStreamsByMusicIdsMock } = vi.hoisted(() => ({
  findStreamsByMusicIdsMock: vi.fn(),
}))

vi.mock('@music/repositories/music-stream', () => ({
  musicStreamRepository: {
    findStreamsByMusicIds: findStreamsByMusicIdsMock,
  },
}))

import { getMusicByAnimeId } from '@music/services/anime-music'
import { CacheTtl } from '@lib/cache/config'

const TRACKS = [
  { id: 1, title: 'Tank!', type: 'OP' },
  { id: 2, title: 'The Real Folk Blues', type: 'ED' },
]

/** What a compute stores: each track with its (here empty) artists. */
const COMPUTED = TRACKS.map((track) => ({
  ...track,
  artists: [],
  streams: [],
}))

describe('getMusicByAnimeId stale-serve degradation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    findMusicByAnimeIdMock.mockResolvedValue(TRACKS)
    findArtistsByMusicIdsMock.mockResolvedValue([])
    findStreamsByMusicIdsMock.mockResolvedValue([])
    setMock.mockResolvedValue('OK')
  })

  it('computes each theme with its artists and store links on a miss', async () => {
    getMock.mockResolvedValue(null)
    findArtistsByMusicIdsMock.mockResolvedValueOnce([
      { id: 9, name: 'The Seatbelts', malId: 42, musicId: 1 },
    ])
    findStreamsByMusicIdsMock.mockResolvedValueOnce([
      {
        id: 3,
        musicId: 2,
        provider: 'spotify',
        url: 'https://open.spotify.com/track/x',
        externalId: 'x',
        country: null,
      },
    ])

    const result = await getMusicByAnimeId(1)

    expect(findArtistsByMusicIdsMock).toHaveBeenCalledWith([1, 2])
    expect(findStreamsByMusicIdsMock).toHaveBeenCalledWith([1, 2])
    expect(result.value.map(({ artists }) => artists)).toEqual([
      [{ name: 'The Seatbelts', malId: 42 }],
      [],
    ])
    expect(result.value.map(({ streams }) => streams)).toEqual([
      [],
      [{ provider: 'spotify', url: 'https://open.spotify.com/track/x' }],
    ])
  })

  it('serves a cache hit with isStale: false without touching the repository', async () => {
    getMock.mockResolvedValueOnce(JSON.stringify(TRACKS))

    const result = await getMusicByAnimeId(5114)

    expect(result).toEqual({ value: TRACKS, isStale: false })
    expect(findMusicByAnimeIdMock).not.toHaveBeenCalled()
  })

  it('serves the stale snapshot with isStale: true when the DB is down', async () => {
    getMock
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(JSON.stringify(TRACKS))
    findMusicByAnimeIdMock.mockRejectedValueOnce(
      dbError('[MUSIC_BY_ANIME_ID]', { animeId: 5114 })
    )

    const result = await getMusicByAnimeId(5114)

    expect(result).toEqual({ value: TRACKS, isStale: true })
    expect(getMock).toHaveBeenNthCalledWith(
      1,
      'music:anime:v2:5114|http://localhost:4321'
    )
    expect(getMock).toHaveBeenNthCalledWith(
      2,
      'music:anime:v2:5114:stale|http://localhost:4321'
    )
  })

  it('rethrows InfraError when the DB is down and no snapshot exists', async () => {
    getMock.mockResolvedValueOnce(null).mockResolvedValueOnce(null)
    findMusicByAnimeIdMock.mockRejectedValueOnce(
      dbError('[MUSIC_BY_ANIME_ID]', { animeId: 5114 })
    )

    await expect(getMusicByAnimeId(5114)).rejects.toMatchObject({
      code: ErrorCodes.DB_ERROR,
    })
  })

  it('bypasses a degraded cache and fetches from the database', async () => {
    getMock.mockRejectedValueOnce(new Error('cache connection refused'))

    const result = await getMusicByAnimeId(5114)

    expect(result).toEqual({ value: COMPUTED, isStale: false })
    expect(findMusicByAnimeIdMock).toHaveBeenCalledWith(5114)
    expect(setMock).toHaveBeenCalledWith(
      'music:anime:v2:5114|http://localhost:4321',
      JSON.stringify(COMPUTED),
      'EX',
      CacheTtl.Medium
    )
  })

  it('writes the stale snapshot with CacheTtl.Stale after a successful compute', async () => {
    getMock.mockResolvedValueOnce(null)

    await getMusicByAnimeId(5114)

    expect(setMock).toHaveBeenCalledWith(
      'music:anime:v2:5114:stale|http://localhost:4321',
      JSON.stringify(COMPUTED),
      'EX',
      CacheTtl.Stale
    )
  })
})
