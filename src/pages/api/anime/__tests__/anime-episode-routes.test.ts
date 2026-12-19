/**
 * Route tests for the episode endpoints under `/api/anime/[malId]/episodes`.
 *
 * @module pages/api/anime/__tests__/anime-episode-routes
 * @remarks
 * Drives the real validation + error-handling wrappers and the real response schemas with a mocked
 * service: param/query coercion → service call → envelope and pagination meta, 400 on bad input,
 * and the 404 codes surfaced from domain errors.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    LOG_LEVEL: 'silent',
  },
}))

const { getEpisodes, getEpisode, getEpisodePlayback, getSegments } = vi.hoisted(
  () => ({
    getEpisodes: vi.fn(),
    getEpisode: vi.fn(),
    getEpisodePlayback: vi.fn(),
    getSegments: vi.fn(),
  })
)
vi.mock('@anime/services/anime-episodes', () => ({
  animeEpisodesService: { getEpisodes, getEpisode, getEpisodePlayback },
}))
vi.mock('@anime/services/skip-times', () => ({
  skipTimesService: { getSegments },
}))

const { GET: listRoute } = await import('../[malId]/episodes/index')
const { GET: detailRoute } = await import('../[malId]/episodes/[number]')
const { GET: playbackRoute } = await import(
  '../[malId]/episodes/[number]/playback'
)
const { GET: skipTimesRoute } = await import(
  '../[malId]/episodes/[number]/skip-times'
)
const { animeNotFound, episodeNotFound } = await import('@anime/errors')

type RouteFn = (ctx: unknown) => Promise<Response>

const callList = (malId: string, search = '') =>
  (listRoute as RouteFn)({
    request: new Request(
      `http://localhost:4321/api/anime/${malId}/episodes${search}`
    ),
    params: { malId },
  })

const callDetail = (
  malId: string,
  number: string,
  search = '',
  locals: { user?: { id: string } } = {}
) =>
  (detailRoute as RouteFn)({
    request: new Request(
      `http://localhost:4321/api/anime/${malId}/episodes/${number}${search}`
    ),
    params: { malId, number },
    locals,
  })

const callPlayback = (malId: string, number: string) =>
  (playbackRoute as RouteFn)({
    request: new Request(
      `http://localhost:4321/api/anime/${malId}/episodes/${number}/playback`
    ),
    params: { malId, number },
  })

const callSkipTimes = (malId: string, number: string, search = '') =>
  (skipTimesRoute as RouteFn)({
    request: new Request(
      `http://localhost:4321/api/anime/${malId}/episodes/${number}/skip-times${search}`
    ),
    params: { malId, number },
  })

const item = {
  id: 10,
  number: 1,
  title: 'Asteroid Blues',
  duration: '25 min',
  aired: '1998-10-23',
  imageUrl: 'http://localhost:4321/media/episode/10/thumbnail',
  altImageText: 'Image for Episode 1: Asteroid Blues',
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GET /api/anime/[malId]/episodes', () => {
  it('returns the page with pagination meta', async () => {
    getEpisodes.mockResolvedValue({
      value: { list: [item], total: 26 },
      isStale: false,
    })

    const res = await callList('1', '?page=2&limit=1')
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(getEpisodes).toHaveBeenCalledWith({ malId: 1, page: 2, limit: 1 })
    expect(body.data).toEqual([item])
    expect(body.meta).toMatchObject({
      stale: false,
      page: 2,
      limit: 1,
      total: 26,
      hasNext: true,
    })
  })

  it('applies default pagination and reports the last page', async () => {
    getEpisodes.mockResolvedValue({
      value: { list: [item], total: 1 },
      isStale: false,
    })

    const body = await (await callList('1')).json()

    expect(getEpisodes).toHaveBeenCalledWith({ malId: 1, page: 1, limit: 24 })
    expect(body.meta.hasNext).toBe(false)
  })

  it('rejects an out-of-range limit with 400', async () => {
    const res = await callList('1', '?limit=101')
    expect(res.status).toBe(400)
    expect(getEpisodes).not.toHaveBeenCalled()
  })

  it('maps a missing anime to 404 ANIME_NOT_FOUND', async () => {
    getEpisodes.mockRejectedValue(animeNotFound(999))

    const res = await callList('999')
    const body = await res.json()

    expect(res.status).toBe(404)
    expect(body.code).toBe('ANIME_NOT_FOUND')
  })
})

describe('GET /api/anime/[malId]/episodes/[number]', () => {
  it('returns the episode detail with signed playback sources and subtitles', async () => {
    const hmac = 'a'.repeat(64)
    const playback = {
      sub: [
        {
          id: '42.sun.sub',
          provider: 'sun',
          serverName: 'VidSrc',
          format: 'hls',
          quality: '1080p',
          priority: 10,
          url: `/api/stream/42.sun.sub/1700086400/${hmac}`,
          audioLanguage: 'ja',
          subtitleType: 'softsub',
          hardsubLanguage: null,
          hasSubtitles: true,
        },
      ],
      dub: [],
      subtitles: [
        {
          id: 7,
          language: 'en',
          label: 'English',
          url: `/api/stream/42.sun.sub/1700086400/${hmac}/vtt/zTlM7GtoUrCgk4IJEESVkQ`,
        },
      ],
      languages: [
        {
          kind: 'sub',
          language: 'en',
          label: 'English',
          sources: ['42.sun.sub'],
        },
      ],
    }
    getEpisode.mockResolvedValue({
      value: { ...item, synopsis: 'Tijuana.', playback },
      isStale: true,
    })

    const res = await callDetail('1', '1')
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(getEpisode).toHaveBeenCalledWith(1, 1, { refresh: false })
    expect(body.data.synopsis).toBe('Tijuana.')
    expect(body.data.playback).toEqual(playback)
    expect(body.meta.stale).toBe(true)
  })

  it('is never publicly cached: the body carries signed stream URLs', async () => {
    getEpisode.mockResolvedValue({
      value: {
        ...item,
        synopsis: 'Tijuana.',
        playback: { sub: [], dub: [], subtitles: [], languages: [] },
      },
      isStale: false,
    })

    const res = await callDetail('1', '1')

    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })

  it('ignores ?refresh=1 for anonymous callers', async () => {
    getEpisode.mockResolvedValue({
      value: {
        ...item,
        synopsis: 'Tijuana.',
        playback: { sub: [], dub: [], subtitles: [], languages: [] },
      },
      isStale: false,
    })

    const res = await callDetail('1', '1', '?refresh=1')

    expect(res.status).toBe(200)
    expect(getEpisode).toHaveBeenCalledWith(1, 1, { refresh: false })
  })

  it('passes refresh: true to the service for a signed-in user with ?refresh=1', async () => {
    getEpisode.mockResolvedValue({
      value: {
        ...item,
        synopsis: 'Tijuana.',
        playback: { sub: [], dub: [], subtitles: [], languages: [] },
      },
      isStale: false,
    })

    const res = await callDetail('1', '1', '?refresh=1', {
      user: { id: 'u1' },
    })

    expect(res.status).toBe(200)
    expect(getEpisode).toHaveBeenCalledWith(1, 1, { refresh: true })
  })

  it('rejects an invalid refresh query value with 400', async () => {
    const res = await callDetail('1', '1', '?refresh=bogus')
    expect(res.status).toBe(400)
    expect(getEpisode).not.toHaveBeenCalled()
  })

  it('returns the episode detail with empty playback when signing is unconfigured', async () => {
    getEpisode.mockResolvedValue({
      value: {
        ...item,
        synopsis: 'Tijuana.',
        playback: { sub: [], dub: [], subtitles: [], languages: [] },
      },
      isStale: false,
    })

    const res = await callDetail('1', '1')
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.playback).toEqual({
      sub: [],
      dub: [],
      subtitles: [],
      languages: [],
    })
  })

  it('rejects a non-integer episode number with 400', async () => {
    const res = await callDetail('1', 'abc')
    expect(res.status).toBe(400)
    expect(getEpisode).not.toHaveBeenCalled()
  })

  it('maps a missing episode to 404 EPISODE_NOT_FOUND', async () => {
    getEpisode.mockRejectedValue(episodeNotFound(1, 99))

    const res = await callDetail('1', '99')
    const body = await res.json()

    expect(res.status).toBe(404)
    expect(body.code).toBe('EPISODE_NOT_FOUND')
  })
})

describe('GET /api/anime/[malId]/episodes/[number]/playback', () => {
  const state = {
    playback: { sub: [], dub: [], subtitles: [], languages: [] },
    pending: true,
  }

  it('returns playback and the pending flag with Cache-Control: no-store', async () => {
    getEpisodePlayback.mockResolvedValue(state)

    const res = await callPlayback('1', '2')
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(getEpisodePlayback).toHaveBeenCalledWith(1, 2)
    expect(body.data).toEqual(state)
    expect(body.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })

  it('rejects a non-integer episode number with 400', async () => {
    const res = await callPlayback('1', 'abc')
    expect(res.status).toBe(400)
    expect(getEpisodePlayback).not.toHaveBeenCalled()
  })

  it('rejects an invalid malId with 400', async () => {
    const res = await callPlayback('abc', '1')
    expect(res.status).toBe(400)
    expect(getEpisodePlayback).not.toHaveBeenCalled()
  })

  it('maps a missing episode to 404 EPISODE_NOT_FOUND', async () => {
    getEpisodePlayback.mockRejectedValue(episodeNotFound(1, 99))

    const res = await callPlayback('1', '99')
    const body = await res.json()

    expect(res.status).toBe(404)
    expect(body.code).toBe('EPISODE_NOT_FOUND')
  })

  it('maps a missing anime to 404 ANIME_NOT_FOUND', async () => {
    getEpisodePlayback.mockRejectedValue(animeNotFound(999))

    const res = await callPlayback('999', '1')
    expect((await res.json()).code).toBe('ANIME_NOT_FOUND')
    expect(res.status).toBe(404)
  })
})

describe('GET /api/anime/[malId]/episodes/[number]/skip-times', () => {
  it('returns skip segments with LONG public cache headers', async () => {
    const segment = { kind: 'Opening', startSeconds: 90, endSeconds: 180 }
    getSegments.mockResolvedValue([segment])

    const res = await callSkipTimes('52991', '1', '?duration=1440')
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(getSegments).toHaveBeenCalledWith(52991, 1, 1440)
    expect(body.data.segments).toEqual([segment])
    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
    )
  })

  it('stamps no-store on validation errors', async () => {
    const res = await callSkipTimes('52991', '1')

    expect(res.status).toBe(400)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(getSegments).not.toHaveBeenCalled()
  })
})
