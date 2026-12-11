/**
 * Tests for {@link musicPreviewService}.
 *
 * @module domains/music/__tests__/services/music-preview-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MusicNotFoundError } from '@music/errors/music-not-found-error'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const m = vi.hoisted(() => ({
  getMusicById: vi.fn(),
  post: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
}))
vi.mock('@music/repositories/music', () => ({
  musicRepository: { getMusicById: m.getMusicById },
}))
vi.mock('@music/services/music-provider-client', () => ({
  musicProviderClient: { post: m.post },
}))
vi.mock('@music/cache/music-preview', () => ({
  musicPreviewCache: { get: m.get, set: m.set },
}))

const { musicPreviewService } = await import('@music/services/music-preview')

const preview = {
  provider: 'itunes',
  previewUrl: 'https://p.test/a.m4a',
  trackName: 'Song',
  artistName: 'Artist',
  matchScore: 0.9,
}

beforeEach(() => {
  vi.resetAllMocks()
  m.getMusicById.mockResolvedValue({ id: 42 })
  m.get.mockResolvedValue(undefined)
})

describe('musicPreviewService.getPreviews', () => {
  it('returns cached previews without calling the scraper', async () => {
    m.get.mockResolvedValue([preview])
    expect(await musicPreviewService.getPreviews(42)).toEqual([preview])
    expect(m.post).not.toHaveBeenCalled()
  })

  it('calls the scraper on a miss and caches the result', async () => {
    m.post.mockResolvedValue({ status: 'ok', data: { previews: [preview] } })
    expect(await musicPreviewService.getPreviews(42)).toEqual([preview])
    expect(m.post).toHaveBeenCalledWith('/v1/resolve-preview', 42)
    expect(m.set).toHaveBeenCalledWith(42, [preview])
  })

  it('caches an empty result so the scraper is not re-hit', async () => {
    m.post.mockResolvedValue({ status: 'ok', data: { previews: [] } })
    expect(await musicPreviewService.getPreviews(42)).toEqual([])
    expect(m.set).toHaveBeenCalledWith(42, [])
  })

  it('throws not found when the music row is missing', async () => {
    m.getMusicById.mockResolvedValue(undefined)
    await expect(musicPreviewService.getPreviews(42)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
    expect(m.post).not.toHaveBeenCalled()
  })

  it('throws not found on a scraper 404', async () => {
    m.post.mockResolvedValue({ status: 'not-found' })
    await expect(musicPreviewService.getPreviews(42)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
  })

  it('answers empty without caching when the scraper is disabled', async () => {
    m.post.mockResolvedValue({ status: 'disabled' })
    expect(await musicPreviewService.getPreviews(42)).toEqual([])
    expect(m.set).not.toHaveBeenCalled()
  })

  it('answers empty and caches briefly when the scraper fails', async () => {
    m.post.mockResolvedValue({ status: 'failed' })
    expect(await musicPreviewService.getPreviews(42)).toEqual([])
    expect(m.set).toHaveBeenCalledWith(42, [], 'failure')
  })
})
