import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { getList, upsert, remove } = vi.hoisted(() => ({
  getList: vi.fn(),
  upsert: vi.fn(),
  remove: vi.fn(),
}))
vi.mock('@user/repositories/user-list', () => ({
  userListRepository: {
    getUserList: getList,
    upsertUserList: upsert,
    deleteUserList: remove,
  },
}))

const { getProgress, upsertProgress, findEpisodeNumber } = vi.hoisted(() => ({
  getProgress: vi.fn(),
  upsertProgress: vi.fn(),
  findEpisodeNumber: vi.fn(),
}))
vi.mock('@user/repositories/watch-progress', () => ({
  watchProgressRepository: {
    getWatchProgress: getProgress,
    upsertWatchProgress: upsertProgress,
    findEpisodeNumber,
  },
}))

import { userListService } from '@user/services/user-list'
import { watchProgressService } from '@user/services/watch-progress'

const listRow = (overrides: Record<string, unknown> = {}) => ({
  userId: 'u1',
  animeId: 1,
  status: 'watching',
  isFavorite: false,
  score: null,
  addedAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-02T00:00:00Z'),
  ...overrides,
})

const progressRow = (overrides: Record<string, unknown> = {}) => ({
  userId: 'u1',
  animeId: 1,
  episodeId: 101,
  episodeNumber: 1,
  progressSeconds: 30,
  durationSeconds: 1400,
  completed: false,
  watchedAt: new Date('2026-03-01T10:00:00Z'),
  updatedAt: new Date('2026-03-01T10:00:00Z'),
  ...overrides,
})

describe('userListService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists entries mapped to the API shape', async () => {
    getList.mockResolvedValue([listRow({ animeId: 7, score: 9 })])
    const res = await userListService.list('u1')
    expect(getList).toHaveBeenCalledWith('u1', {})
    expect(res).toEqual([
      {
        animeId: 7,
        status: 'watching',
        isFavorite: false,
        score: 9,
        addedAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    ])
  })

  it('forwards the status and isFavorite filters', async () => {
    getList.mockResolvedValue([])
    await userListService.list('u1', { status: 'completed', isFavorite: true })
    expect(getList).toHaveBeenCalledWith('u1', {
      status: 'completed',
      isFavorite: true,
    })
  })

  it('upserts an entry and maps the stored row', async () => {
    upsert.mockResolvedValue(listRow({ status: 'completed', score: 8 }))
    const entry = {
      animeId: 1,
      status: 'completed',
      isFavorite: false,
      score: 8,
    }
    const res = await userListService.upsert('u1', entry as never)
    expect(upsert).toHaveBeenCalledWith('u1', entry)
    expect(res).toMatchObject({ animeId: 1, status: 'completed', score: 8 })
  })

  it('removes and returns snapshot or null', async () => {
    remove.mockResolvedValue(listRow())
    expect(await userListService.remove('u1', 1)).toMatchObject({
      removed: true,
      entry: { animeId: 1 },
    })
    remove.mockResolvedValue(null)
    expect(await userListService.remove('u1', 2)).toEqual({
      removed: false,
      entry: null,
    })
  })
})

describe('watchProgressService.list', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps the most recently watched incomplete row per anime', async () => {
    getProgress.mockResolvedValue([
      progressRow({
        animeId: 1,
        episodeId: 101,
        watchedAt: new Date('2026-03-01T10:00:00Z'),
      }),
      progressRow({
        animeId: 2,
        episodeId: 201,
        watchedAt: new Date('2026-03-03T10:00:00Z'),
      }),
      progressRow({
        animeId: 1,
        episodeId: 102,
        episodeNumber: 2,
        watchedAt: new Date('2026-03-02T10:00:00Z'),
      }),
      progressRow({
        animeId: 3,
        episodeId: 301,
        completed: true,
        watchedAt: new Date('2026-03-04T10:00:00Z'),
      }),
    ])

    const res = await watchProgressService.list('u1')

    expect(res.map((r) => [r.animeId, r.episodeId])).toEqual([
      [2, 201],
      [1, 102],
    ])
    expect(res[0].watchedAt).toBe('2026-03-03T10:00:00.000Z')
  })

  it('returns every episode of the requested anime, completed included', async () => {
    getProgress.mockResolvedValue([
      progressRow({ animeId: 1, episodeId: 101, completed: true }),
      progressRow({ animeId: 2, episodeId: 201 }),
      progressRow({ animeId: 1, episodeId: 102, episodeNumber: 2 }),
    ])

    const res = await watchProgressService.list('u1', 1)

    expect(res.map((r) => r.episodeId)).toEqual([101, 102])
  })
})

describe('watchProgressService.upsert', () => {
  beforeEach(() => vi.clearAllMocks())

  it('upserts and fills the episode number from the catalog', async () => {
    findEpisodeNumber.mockResolvedValue(7)
    upsertProgress.mockResolvedValue(
      progressRow({ animeId: 2, episodeId: 20, episodeNumber: 7 })
    )
    const res = await watchProgressService.upsert('u1', {
      animeId: 2,
      episodeId: 20,
      progressSeconds: 10,
      durationSeconds: 100,
    })
    expect(res).toMatchObject({ animeId: 2, episodeId: 20, episodeNumber: 7 })
    expect(findEpisodeNumber).toHaveBeenCalledWith(2, 20)
    expect(upsertProgress).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ episodeNumber: 7 }),
      false
    )
  })

  it('does not read every progress row (O(1) path)', async () => {
    findEpisodeNumber.mockResolvedValue(1)
    upsertProgress.mockResolvedValue(progressRow({ animeId: 2, episodeId: 20 }))
    await watchProgressService.upsert('u1', {
      animeId: 2,
      episodeId: 20,
      progressSeconds: 10,
    })
    expect(getProgress).not.toHaveBeenCalled()
  })

  it('marks completed at 90 percent', async () => {
    findEpisodeNumber.mockResolvedValue(1)
    upsertProgress.mockResolvedValue(
      progressRow({ animeId: 2, episodeId: 20, completed: true })
    )
    await watchProgressService.upsert('u1', {
      animeId: 2,
      episodeId: 20,
      progressSeconds: 1300,
      durationSeconds: 1420,
    })
    expect(upsertProgress).toHaveBeenCalledWith('u1', expect.anything(), true)
  })

  it('rejects an episode that does not belong to the anime', async () => {
    findEpisodeNumber.mockResolvedValue(undefined)
    await expect(
      watchProgressService.upsert('u1', {
        animeId: 2,
        episodeId: 99,
        progressSeconds: 10,
      })
    ).rejects.toMatchObject({ code: 'EPISODE_NOT_FOUND' })
    expect(upsertProgress).not.toHaveBeenCalled()
  })
})
