/**
 * Tests for {@link getAnimeListState}.
 *
 * @module domains/user/__tests__/utils/get-anime-list-state
 * @remarks
 * Anonymous visitors never touch the user services; signed-in failures fall
 * back to the empty state so the detail page still renders.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({ list: vi.fn(), progress: vi.fn() }))
vi.mock('@user/services/user-list', () => ({
  userListService: { list: mocks.list },
}))
vi.mock('@user/services/watch-progress', () => ({
  watchProgressService: { list: mocks.progress },
}))

const { getAnimeListState } = await import('@user/utils/anime-list-state')

const empty = { isAuthenticated: false, entry: null, watchedEpisodes: 0 }

beforeEach(() => {
  vi.clearAllMocks()
  mocks.list.mockResolvedValue([
    { animeId: 5, status: 'completed', isFavorite: false, score: null },
    { animeId: 1, status: 'watching', isFavorite: true, score: 9 },
  ])
  mocks.progress.mockResolvedValue([
    { episodeNumber: 1, completed: true },
    { episodeNumber: 2, completed: true },
    { episodeNumber: 3, completed: false },
  ])
})

describe('getAnimeListState', () => {
  it('returns the anonymous state without querying', async () => {
    expect(await getAnimeListState(undefined, 1)).toEqual(empty)
    expect(mocks.list).not.toHaveBeenCalled()
  })

  it('picks the entry of this anime and counts completed episodes', async () => {
    expect(await getAnimeListState('user-1', 1)).toEqual({
      isAuthenticated: true,
      entry: { status: 'watching', isFavorite: true, score: 9 },
      watchedEpisodes: 2,
    })
    expect(mocks.progress).toHaveBeenCalledWith('user-1', 1)
  })

  it('returns no entry when the anime is not in a list', async () => {
    mocks.list.mockResolvedValue([])
    expect(await getAnimeListState('user-1', 1)).toEqual({
      isAuthenticated: true,
      entry: null,
      watchedEpisodes: 2,
    })
  })

  it('falls back to an empty signed-in state on failure', async () => {
    mocks.list.mockRejectedValue(new Error('db down'))
    expect(await getAnimeListState('user-1', 1)).toEqual({
      ...empty,
      isAuthenticated: true,
    })
  })
})
