/**
 * The continue list and next episodes that have not aired.
 *
 * @module domains/user/__tests__/services/continue-aired
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const repo = vi.hoisted(() => ({ findAnime: vi.fn(), findManga: vi.fn() }))
const contexts = vi.hoisted(() => vi.fn())
vi.mock('@anime/services/anime-episodes/release-context', () => ({
  loadReleaseContexts: contexts,
}))
vi.mock('@user/repositories/continue', () => ({ continueRepository: repo }))

import { continueService } from '@user/services/continue'

describe('continueService unreleased next episode', () => {
  const finished = (animeId: number, nextEpisodeAired: string | null) => ({
    animeId,
    title: `Anime ${animeId}`,
    episodeId: 1,
    episodeNumber: 1,
    episodeTitle: null,
    progressSeconds: 100,
    durationSeconds: 100,
    finished: true,
    nextEpisodeId: 2,
    nextEpisodeNumber: 2,
    nextEpisodeTitle: null,
    nextEpisodeAired,
    updatedAt: new Date(animeId),
  })
  const facts = {
    status: 'Currently Airing',
    broadcastDay: 'Saturdays',
    broadcastTime: '23:00',
    airedFrom: '2020-01-04',
    airedTo: null,
  }

  it('leaves the title out until it airs, and keeps a released one', async () => {
    repo.findAnime.mockResolvedValue([
      finished(1, '2999-01-01'),
      finished(2, '2020-01-11'),
      { ...finished(3, '2999-01-01'), finished: false },
    ])
    repo.findManga.mockResolvedValue([])
    contexts.mockResolvedValue(
      new Map([1, 2].map((id) => [id, { facts, dated: [] }]))
    )
    const items = await continueService.list('u1')
    expect(items).toMatchObject([
      { animeId: 3, episodeNumber: 1 },
      { animeId: 2, episodeNumber: 2 },
    ])
    expect(contexts).toHaveBeenCalledTimes(1)
    expect(contexts).toHaveBeenCalledWith([1, 2])
  })
})
