/**
 * Continue list and manga progress services.
 *
 * @module domains/user/__tests__/services/continue
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const repo = vi.hoisted(() => ({
  findAnime: vi.fn(),
  findManga: vi.fn(),
  dismiss: vi.fn(),
  findDismissed: vi.fn(),
  restore: vi.fn(),
  upsert: vi.fn(),
}))
vi.mock('@anime/services/anime-episodes', () => ({
  loadReleaseContexts: vi.fn(async () => new Map()),
}))
vi.mock('@user/repositories/continue', () => ({ continueRepository: repo }))
vi.mock('@user/repositories/manga-progress', () => ({
  mangaProgressRepository: repo,
}))

import { continueService } from '@user/services/continue'
import { mangaProgressService } from '@user/services/manga-progress'

beforeEach(() => vi.clearAllMocks())

describe('continueService', () => {
  it('merges both lists of that user, newest first', async () => {
    repo.findAnime.mockResolvedValue([
      {
        animeId: 20,
        title: 'Naruto',
        episodeId: 9,
        episodeNumber: 2,
        episodeTitle: null,
        progressSeconds: 10,
        durationSeconds: null,
        updatedAt: new Date(1000),
      },
    ])
    repo.findManga.mockResolvedValue([
      {
        mangaId: 13,
        title: 'One Piece',
        source: 'mangadex',
        chapterId: '5',
        chapterNumber: 5,
        page: 1,
        pageCount: 9,
        updatedAt: new Date(2000),
      },
    ])
    const items = await continueService.list('u1')
    expect(items.map((item) => item.kind)).toEqual(['manga', 'anime'])
    expect(repo.findAnime).toHaveBeenCalledWith('u1', 20, false)
    expect(repo.findManga).toHaveBeenCalledWith('u1', 20, false)
  })

  it('lifts the parental floor only when asked', async () => {
    repo.findAnime.mockResolvedValue([])
    repo.findManga.mockResolvedValue([])
    await continueService.list('u1', true)
    expect(repo.findAnime).toHaveBeenCalledWith('u1', 20, true)
    expect(repo.findManga).toHaveBeenCalledWith('u1', 20, true)
  })

  it('answers an empty list when nothing was started', async () => {
    repo.findAnime.mockResolvedValue([])
    repo.findManga.mockResolvedValue([])
    await expect(continueService.list('u1')).resolves.toEqual([])
  })
})

describe('continueService removals', () => {
  it('removes one title and lists what was removed', async () => {
    await continueService.dismiss('u1', 'anime', 20)
    expect(repo.dismiss).toHaveBeenCalledWith('u1', 'anime', 20)
    repo.findDismissed.mockResolvedValue([
      { kind: 'manga', mediaId: 13, dismissedAt: new Date(0) },
    ])
    await expect(continueService.dismissed('u1')).resolves.toEqual([
      { kind: 'manga', id: 13, at: '1970-01-01T00:00:00.000Z' },
    ])
  })
})

describe('continueService restore', () => {
  it('answers the removal date that dismissing replaced', async () => {
    repo.dismiss.mockResolvedValueOnce(new Date(0)).mockResolvedValueOnce(null)
    await expect(continueService.dismiss('u1', 'anime', 20)).resolves.toBe(
      '1970-01-01T00:00:00.000Z'
    )
    await expect(continueService.dismiss('u1', 'anime', 20)).resolves.toBeNull()
  })

  it('puts the previous removal back, or none', async () => {
    await continueService.restore('u1', 'manga', 13, new Date(0).toISOString())
    expect(repo.restore).toHaveBeenCalledWith('u1', 'manga', 13, new Date(0))
    await continueService.restore('u1', 'manga', 13)
    expect(repo.restore).toHaveBeenLastCalledWith('u1', 'manga', 13, null)
  })
})

describe('mangaProgressService', () => {
  it('saves the entry for the given user', async () => {
    const entry = {
      mangaId: 13,
      source: 'mangadex',
      chapterId: '5',
      chapterNumber: 5,
      page: 1,
      pageCount: 9,
    }
    repo.upsert.mockResolvedValue(undefined)
    await mangaProgressService.save('u1', entry)
    expect(repo.upsert).toHaveBeenCalledWith('u1', entry)
  })
})
