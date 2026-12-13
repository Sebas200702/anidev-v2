/**
 * Tests for {@link musicLyricsService}.
 *
 * @module domains/music/__tests__/lyrics/music-lyrics-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MusicNotFoundError } from '@music/errors/music-not-found-error'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const m = vi.hoisted(() => ({
  getMusicById: vi.fn(),
  findLyrics: vi.fn(),
  upsertLyrics: vi.fn(),
  findCut: vi.fn(),
  upsertPendingCut: vi.fn(),
  post: vi.fn(),
  has: vi.fn(),
  mark: vi.fn(),
}))

vi.mock('@music/repositories/music', () => ({
  musicRepository: { getMusicById: m.getMusicById },
}))
vi.mock('@music/repositories/music-lyrics', () => ({
  musicLyricsRepository: {
    findLyricsByMusicId: m.findLyrics,
    upsertLyrics: m.upsertLyrics,
    findCut: m.findCut,
    upsertPendingCut: m.upsertPendingCut,
  },
}))
vi.mock('@music/services/music-provider-client', () => ({
  musicProviderClient: { post: m.post },
}))
vi.mock('@music/cache/music-lyrics-failure', () => ({
  musicLyricsFailureCache: { has: m.has, mark: m.mark },
}))

vi.mock('@music/services/lyrics-translation/instance', () => ({
  lyricsTranslationService: { isEnabled: false, translate: vi.fn() },
}))

const { musicLyricsService } = await import('@music/services/music-lyrics')

const stored = {
  musicId: 42,
  source: 'lrclib',
  synced: true,
  lrc: '[00:01.00]hello\n[00:02.00]world',
  plain: null,
  translationLrc: null,
  matchScore: 0.9,
}

beforeEach(() => {
  vi.resetAllMocks()
  m.getMusicById.mockResolvedValue({ id: 42 })
  m.has.mockResolvedValue(false)
  m.findLyrics.mockResolvedValue(undefined)
  m.findCut.mockResolvedValue(undefined)
})

describe('musicLyricsService.getLyrics', () => {
  it('throws MusicNotFoundError for a missing track', async () => {
    m.getMusicById.mockResolvedValue(undefined)
    await expect(musicLyricsService.getLyrics(42)).rejects.toBeInstanceOf(
      MusicNotFoundError
    )
  })

  it('serves persisted lyrics without calling the scraper', async () => {
    m.findLyrics.mockResolvedValue(stored)
    const res = await musicLyricsService.getLyrics(42)
    expect(m.post).not.toHaveBeenCalled()
    expect(res.lyrics).toMatchObject({
      source: 'lrclib',
      synced: true,
      aligned: false,
      lines: [
        { timeMs: 1000, text: 'hello' },
        { timeMs: 2000, text: 'world' },
      ],
    })
  })

  it('resolves through the scraper once and persists the raw lyrics', async () => {
    m.post.mockResolvedValue({
      status: 'ok',
      data: {
        lyrics: {
          source: 'netease',
          synced: true,
          lrc: '[00:01.00]a',
          translation: '[00:01.00]A',
          matchScore: 0.8,
        },
      },
    })
    const res = await musicLyricsService.getLyrics(42)
    expect(m.post).toHaveBeenCalledWith('/v1/resolve-lyrics', 42)
    expect(m.upsertLyrics).toHaveBeenCalledWith(
      expect.objectContaining({ musicId: 42, source: 'netease', synced: true })
    )
    expect(res.lyrics?.lines).toEqual([{ timeMs: 1000, text: 'a' }])
    expect(res.lyrics?.translations).toEqual({
      und: { source: 'netease', label: 'Translation', lines: ['A'] },
    })
  })

  it('returns plain lines, not synced, when only plain text exists', async () => {
    m.findLyrics.mockResolvedValue({
      ...stored,
      synced: false,
      lrc: null,
      plain: 'one\ntwo',
    })
    const res = await musicLyricsService.getLyrics(42)
    expect(res.lyrics).toMatchObject({
      synced: false,
      lines: [{ text: 'one' }, { text: 'two' }],
      plain: 'one\ntwo',
    })
  })

  it('marks the failure key when the scraper fails and skips it afterwards', async () => {
    m.post.mockResolvedValue({ status: 'failed' })
    expect((await musicLyricsService.getLyrics(42)).lyrics).toBeNull()
    expect(m.mark).toHaveBeenCalledWith(42)

    m.has.mockResolvedValue(true)
    m.post.mockClear()
    expect((await musicLyricsService.getLyrics(42)).lyrics).toBeNull()
    expect(m.post).not.toHaveBeenCalled()
  })

  it('marks the failure key when the scraper finds no lyrics', async () => {
    m.post.mockResolvedValue({ status: 'ok', data: { lyrics: null } })
    expect((await musicLyricsService.getLyrics(42)).lyrics).toBeNull()
    expect(m.mark).toHaveBeenCalledWith(42)
    expect(m.upsertPendingCut).not.toHaveBeenCalled()
  })

  it('returns the aligned cut lines with confidence', async () => {
    m.findLyrics.mockResolvedValue(stored)
    m.findCut.mockResolvedValue({
      status: 'aligned',
      confidence: 0.91,
      lines: [{ timeMs: 500, text: 'hi', romaji: 'hai', es: 'hola', en: 'hi' }],
    })
    const res = await musicLyricsService.getLyrics(42, 'version:7')
    expect(m.findCut).toHaveBeenCalledWith(42, 'version:7')
    expect(res.lyrics).toMatchObject({
      aligned: true,
      confidence: 0.91,
      lines: [{ timeMs: 500, romaji: 'hai' }],
      translations: {
        es: { label: 'Spanish', lines: ['hola'] },
        en: { label: 'English', lines: ['hi'] },
      },
    })
    expect(m.upsertPendingCut).not.toHaveBeenCalled()
  })

  it('returns raw lines and queues a pending cut when not aligned', async () => {
    m.findLyrics.mockResolvedValue(stored)
    const res = await musicLyricsService.getLyrics(42, 'version:7')
    expect(m.upsertPendingCut).toHaveBeenCalledWith(42, 'version:7')
    expect(res.lyrics?.aligned).toBe(false)
    expect(res.cutStatus).toBe('pending')
  })

  it('bumps a still-pending cut each time it is requested again', async () => {
    m.findLyrics.mockResolvedValue(stored)
    m.findCut.mockResolvedValue({ status: 'pending', lines: null })
    const res = await musicLyricsService.getLyrics(42, 'version:7')
    expect(m.upsertPendingCut).toHaveBeenCalledWith(42, 'version:7')
    expect(res.cutStatus).toBe('pending')
  })

  it('does not requeue a cut the worker already settled', async () => {
    m.findLyrics.mockResolvedValue(stored)
    m.findCut.mockResolvedValue({ status: 'plain', lines: null })
    await musicLyricsService.getLyrics(42, 'version:7')
    expect(m.upsertPendingCut).not.toHaveBeenCalled()
  })
})
