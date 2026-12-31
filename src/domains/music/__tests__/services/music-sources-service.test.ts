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
  findVersions: vi.fn(),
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
  musicVersionRepository: {
    findVersionsByMusicId: m.findVersions,
    findResolutionsByVersionIds: m.findResolutions,
  },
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
  m.findVersions.mockResolvedValue([])
  m.findResolutions.mockResolvedValue([])
})

describe('musicSourceService.getSources', () => {
  it('serves stored files without calling the scraper', async () => {
    m.findVersions.mockResolvedValue([{ versionId: 11133, version: 1 }])
    m.findResolutions.mockResolvedValue([
      {
        musicVersionId: 11133,
        resolution: '1080',
        audioUrl: 'https://a.moe/ed.ogg',
        videoUrl: 'https://v.moe/ed.webm',
      },
    ])
    expect(await musicSourceService.getSources(42)).toEqual([
      {
        provider: 'stored',
        audioUrl: 'https://a.moe/ed.ogg',
        videoUrl: 'https://v.moe/ed.webm',
        resolution: '1080',
        versionId: 11133,
        version: 1,
      },
    ])
    expect(m.findResolutions).toHaveBeenCalledWith([11133])
    expect(m.post).not.toHaveBeenCalled()
  })

  it('resolves through the scraper when no stored file is playable', async () => {
    m.findVersions.mockResolvedValue([{ versionId: 1, version: 1 }])
    m.findResolutions.mockResolvedValue([
      {
        musicVersionId: 1,
        resolution: '720',
        audioUrl: null,
        videoUrl: 'https://www.youtube.com/watch',
      },
    ])
    m.post.mockResolvedValue({ status: 'ok', data: { sources: [] } })
    await musicSourceService.getSources(42)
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

  it('deduplicates concurrent getSources calls for the same musicId', async () => {
    let resolvePost!: (value: unknown) => void
    m.post.mockReturnValue(
      new Promise((resolve) => {
        resolvePost = resolve
      })
    )

    const p1 = musicSourceService.getSources(42)
    const p2 = musicSourceService.getSources(42)

    await vi.waitFor(() => {
      expect(m.post).toHaveBeenCalledTimes(1)
    })

    resolvePost({
      status: 'ok',
      data: {
        sources: [
          {
            provider: 'animethemes',
            kind: 'full',
            audioUrl: 'https://a.moe/42.ogg',
          },
        ],
      },
    })

    const [r1, r2] = await Promise.all([p1, p2])
    const expected = [
      { provider: 'animethemes', audioUrl: 'https://a.moe/42.ogg' },
    ]
    expect(r1).toEqual(expected)
    expect(r2).toEqual(expected)
    expect(m.post).toHaveBeenCalledTimes(1)
    expect(m.getMusicById).toHaveBeenCalledTimes(1)
  })

  it('clears the in-flight entry after settlement so subsequent calls run fresh', async () => {
    m.post.mockResolvedValueOnce({
      status: 'ok',
      data: {
        sources: [
          {
            provider: 'animethemes',
            kind: 'full',
            audioUrl: 'https://a.moe/first.ogg',
          },
        ],
      },
    })
    m.post.mockResolvedValueOnce({
      status: 'ok',
      data: {
        sources: [
          {
            provider: 'animethemes',
            kind: 'full',
            audioUrl: 'https://a.moe/second.ogg',
          },
        ],
      },
    })

    const first = await musicSourceService.getSources(42)
    const second = await musicSourceService.getSources(42)

    expect(first).toEqual([
      { provider: 'animethemes', audioUrl: 'https://a.moe/first.ogg' },
    ])
    expect(second).toEqual([
      { provider: 'animethemes', audioUrl: 'https://a.moe/second.ogg' },
    ])
    expect(m.post).toHaveBeenCalledTimes(2)
  })

  it('clears the in-flight entry after rejection so subsequent calls run fresh', async () => {
    m.post.mockResolvedValueOnce({ status: 'not-found' })
    m.post.mockResolvedValueOnce({
      status: 'ok',
      data: {
        sources: [
          {
            provider: 'animethemes',
            kind: 'full',
            audioUrl: 'https://a.moe/recovered.ogg',
          },
        ],
      },
    })

    await expect(musicSourceService.getSources(42)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
    const recovered = await musicSourceService.getSources(42)

    expect(recovered).toEqual([
      { provider: 'animethemes', audioUrl: 'https://a.moe/recovered.ogg' },
    ])
    expect(m.post).toHaveBeenCalledTimes(2)
  })

  it('resolves concurrent calls for different musicIds independently', async () => {
    m.getMusicById.mockImplementation(async (id: number) => ({ id }))

    let resolve42!: (value: unknown) => void
    let resolve99!: (value: unknown) => void
    m.post.mockImplementation((_path: string, id: number) => {
      if (id === 42) {
        return new Promise((resolve) => {
          resolve42 = resolve
        })
      }
      return new Promise((resolve) => {
        resolve99 = resolve
      })
    })

    const p42 = musicSourceService.getSources(42)
    const p99 = musicSourceService.getSources(99)

    await vi.waitFor(() => {
      expect(m.post).toHaveBeenCalledTimes(2)
    })

    resolve42({
      status: 'ok',
      data: {
        sources: [
          {
            provider: 'animethemes',
            kind: 'full',
            audioUrl: 'https://a.moe/42.ogg',
          },
        ],
      },
    })
    resolve99({
      status: 'ok',
      data: {
        sources: [
          {
            provider: 'animethemes',
            kind: 'full',
            audioUrl: 'https://a.moe/99.ogg',
          },
        ],
      },
    })

    const [r42, r99] = await Promise.all([p42, p99])
    expect(r42).toEqual([
      { provider: 'animethemes', audioUrl: 'https://a.moe/42.ogg' },
    ])
    expect(r99).toEqual([
      { provider: 'animethemes', audioUrl: 'https://a.moe/99.ogg' },
    ])
    expect(m.post).toHaveBeenCalledWith('/v1/resolve-music', 42)
    expect(m.post).toHaveBeenCalledWith('/v1/resolve-music', 99)
  })
})
