/**
 * Tests for {@link musicSourceService}.
 *
 * @module domains/music/__tests__/services/music-sources-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MusicNotFoundError } from '@music/errors/music-not-found-error'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const m = vi.hoisted(() => ({
  getMusicById: vi.fn(),
  findResolutions: vi.fn(),
  getCached: vi.fn(),
  setCached: vi.fn(),
  post: vi.fn(),
  has: vi.fn(),
  mark: vi.fn(),
}))

vi.mock('@music/repositories/music', () => ({
  musicRepository: { getMusicById: m.getMusicById },
}))
vi.mock('@music/repositories/music-version', () => ({
  musicVersionRepository: { findResolutionsByVersionIds: m.findResolutions },
}))
vi.mock('@music/cache/music-sources', () => ({
  musicSourcesCache: { get: m.getCached, set: m.setCached },
}))
vi.mock('@music/services/music-provider-client', () => ({
  musicProviderClient: { post: m.post },
}))
vi.mock('@music/cache/music-source-failure', () => ({
  musicSourceFailureCache: { has: m.has, mark: m.mark },
}))

const { musicSourceService } = await import('@music/services/music-sources')

beforeEach(() => {
  vi.resetAllMocks()
  m.getMusicById.mockResolvedValue({ id: 42 })
  m.getCached.mockResolvedValue(null)
  m.has.mockResolvedValue(false)
})

describe('musicSourceService.getSources', () => {
  it('never reads stored files', async () => {
    m.post.mockResolvedValue({ status: 'ok', data: { sources: [] } })
    await musicSourceService.getSources(42)
    expect(m.findResolutions).not.toHaveBeenCalled()
    expect(m.post).toHaveBeenCalledOnce()
  })

  it('serves a cached resolve without calling the scraper', async () => {
    const cached = [
      { provider: 'animethemes', audioUrl: 'https://a.moe/1.ogg' },
    ]
    m.getCached.mockResolvedValue(cached)
    expect(await musicSourceService.getSources(42)).toEqual(cached)
    expect(m.post).not.toHaveBeenCalled()
  })

  it('resolves through the scraper and caches the result', async () => {
    m.post.mockResolvedValue({
      status: 'ok',
      data: {
        sources: [
          {
            provider: 'animethemes',
            kind: 'full',
            audioUrl: 'https://a.moe/1.ogg',
          },
          {
            provider: 'animethemes',
            kind: 'clip',
            audioUrl: 'https://a.moe/2.ogg',
          },
        ],
      },
    })
    const sources = await musicSourceService.getSources(42)
    expect(m.post).toHaveBeenCalledWith('/v1/resolve-music', 42)
    expect(sources).toEqual([
      { provider: 'animethemes', audioUrl: 'https://a.moe/1.ogg' },
    ])
    expect(m.setCached).toHaveBeenCalledWith(42, sources)
  })

  it('never returns YouTube or Spotify sources', async () => {
    m.post.mockResolvedValue({
      status: 'ok',
      data: {
        sources: [
          { provider: 'youtube', kind: 'full', videoUrl: 'https://x.test/v' },
          {
            provider: 'other',
            kind: 'full',
            audioUrl: 'https://www.youtube.com/a',
          },
          {
            provider: 'other',
            kind: 'full',
            audioUrl: 'https://open.spotify.com/a',
          },
        ],
      },
    })
    expect(await musicSourceService.getSources(42)).toEqual([])
  })

  it('marks the failure key when the scraper fails', async () => {
    m.post.mockResolvedValue({ status: 'failed' })
    expect(await musicSourceService.getSources(42)).toEqual([])
    expect(m.mark).toHaveBeenCalledWith(42)
  })

  it('skips the scraper while the failure key is set', async () => {
    m.has.mockResolvedValue(true)
    expect(await musicSourceService.getSources(42)).toEqual([])
    expect(m.post).not.toHaveBeenCalled()
  })

  it('marks the failure key when the scraper has no sources', async () => {
    m.post.mockResolvedValue({ status: 'ok', data: { sources: [] } })
    expect(await musicSourceService.getSources(42)).toEqual([])
    expect(m.mark).toHaveBeenCalledWith(42)
  })

  it('throws not found on a scraper 404', async () => {
    m.post.mockResolvedValue({ status: 'not-found' })
    await expect(musicSourceService.getSources(42)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
  })

  it('throws not found when the music row is missing', async () => {
    m.getMusicById.mockResolvedValue(undefined)
    await expect(musicSourceService.getSources(42)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
    expect(m.post).not.toHaveBeenCalled()
  })
})
