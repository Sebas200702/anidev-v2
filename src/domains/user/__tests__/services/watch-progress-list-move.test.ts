/**
 * Moving an anime in the list while episode progress is saved.
 *
 * @module domains/user/__tests__/services/watch-progress-list-move
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const progress = vi.hoisted(() => ({
  findEpisodeNumber: vi.fn(),
  findEpisodeCount: vi.fn(),
  upsertWatchProgress: vi.fn(),
}))
const list = vi.hoisted(() => ({ advanceFromProgress: vi.fn() }))
vi.mock('@user/repositories/watch-progress', () => ({
  watchProgressRepository: progress,
}))
vi.mock('@user/repositories/user-list', () => ({ userListRepository: list }))

import { watchProgressService } from '@user/services/watch-progress'

const at = new Date('2026-03-01T10:00:00Z')
const row = {
  userId: 'u1',
  animeId: 1,
  episodeId: 101,
  episodeNumber: 3,
  progressSeconds: 0,
  durationSeconds: 1000,
  completed: true,
  watchedAt: at,
  updatedAt: at,
}
const entry = (extra: Record<string, unknown> = {}) => ({
  animeId: 1,
  episodeId: 101,
  episodeNumber: 3,
  progressSeconds: 950,
  durationSeconds: 1000,
  ...extra,
})
beforeEach(() => {
  vi.resetAllMocks()
  progress.findEpisodeNumber.mockResolvedValue(3)
  progress.findEpisodeCount.mockResolvedValue(12)
  progress.upsertWatchProgress.mockImplementation(
    async (_u: string, _e: unknown, completed: boolean) => ({
      ...row,
      completed,
    })
  )
  list.advanceFromProgress.mockResolvedValue(undefined)
})

describe('old request body (no new fields)', () => {
  it('keeps the 0.9 threshold and never touches the list', async () => {
    await watchProgressService.upsert('u1', entry() as never)
    expect(progress.upsertWatchProgress).toHaveBeenCalledWith(
      'u1',
      expect.anything(),
      true
    )
    await watchProgressService.upsert(
      'u1',
      entry({ progressSeconds: 850 }) as never
    )
    expect(progress.upsertWatchProgress).toHaveBeenLastCalledWith(
      'u1',
      expect.anything(),
      false
    )
    expect(list.advanceFromProgress).not.toHaveBeenCalled()
  })
})

describe('completionThreshold', () => {
  it('counts the episode from the chosen share', async () => {
    await watchProgressService.upsert(
      'u1',
      entry({ progressSeconds: 800, completionThreshold: 0.8 }) as never
    )
    expect(progress.upsertWatchProgress).toHaveBeenCalledWith(
      'u1',
      expect.anything(),
      true
    )
  })

  it('clamps it between 0.5 and 1', async () => {
    await watchProgressService.upsert(
      'u1',
      entry({ progressSeconds: 400, completionThreshold: 0.1 }) as never
    )
    expect(progress.upsertWatchProgress).toHaveBeenLastCalledWith(
      'u1',
      expect.anything(),
      false
    )
    await watchProgressService.upsert(
      'u1',
      entry({ progressSeconds: 999, completionThreshold: 7 }) as never
    )
    expect(progress.upsertWatchProgress).toHaveBeenLastCalledWith(
      'u1',
      expect.anything(),
      false
    )
  })
})

describe('moveInList', () => {
  const run = (extra: Record<string, unknown> = {}) =>
    watchProgressService.upsert(
      'u1',
      entry({ moveInList: true, ...extra }) as never
    )

  it('advances the list with the episode number of the database', async () => {
    await run({ episodeNumber: 99 })
    expect(list.advanceFromProgress).toHaveBeenCalledWith('u1', 1, 3, 12)
  })

  it.each([null, 0])('passes an unknown total (%s) as it is', async (total) => {
    progress.findEpisodeCount.mockResolvedValue(total)
    await run()
    expect(list.advanceFromProgress).toHaveBeenCalledWith('u1', 1, 3, total)
  })

  it('does nothing while the episode is not completed', async () => {
    await run({ progressSeconds: 100 })
    expect(list.advanceFromProgress).not.toHaveBeenCalled()
  })

  it('still returns the saved progress when the list fails', async () => {
    list.advanceFromProgress.mockRejectedValue(new Error('db down'))
    await expect(run()).resolves.toMatchObject({ episodeId: 101 })
  })
})
