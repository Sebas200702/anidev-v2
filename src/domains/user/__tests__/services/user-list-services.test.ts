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

vi.mock('@user/mappers/user-list', () => ({
  mapUserList: (rows: any[]) => rows.map((r) => ({ animeId: r.animeId })),
  mapUserListEntry: (row: any) => ({ animeId: row.animeId }),
}))
vi.mock('@user/mappers/watch-progress', () => ({
  mapWatchProgress: (rows: any[]) => rows.map((r) => ({ animeId: r.animeId })),
  mapWatchProgressEntry: (row: any) => ({ animeId: row.animeId }),
}))

import { userListService } from '@user/services/user-list'
import { watchProgressService } from '@user/services/watch-progress'

describe('userListService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists entries', async () => {
    getList.mockResolvedValue([{ animeId: 1 }])
    const res = await userListService.list('u1')
    expect(res).toEqual([{ animeId: 1 }])
  })

  it('upserts entry', async () => {
    upsert.mockResolvedValue({ animeId: 1 })
    const res = await userListService.upsert('u1', {
      animeId: 1,
      status: 'watching',
      isFavorite: false,
    } as any)
    expect(res).toEqual({ animeId: 1 })
  })

  it('removes and returns snapshot or null', async () => {
    remove.mockResolvedValue({ animeId: 1 })
    expect(await userListService.remove('u1', 1)).toEqual({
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

describe('watchProgressService', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists entries', async () => {
    getProgress.mockResolvedValue([{ animeId: 2 }])
    const res = await watchProgressService.list('u1')
    expect(res).toEqual([{ animeId: 2 }])
  })

  it('upserts and fills the episode number from the catalog', async () => {
    findEpisodeNumber.mockResolvedValue(7)
    upsertProgress.mockResolvedValue({ animeId: 2 })
    const res = await watchProgressService.upsert('u1', {
      animeId: 2,
      episodeId: 20,
      progressSeconds: 10,
      durationSeconds: 100,
    })
    expect(res).toMatchObject({ animeId: 2 })
    expect(findEpisodeNumber).toHaveBeenCalledWith(2, 20)
    expect(upsertProgress).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ episodeNumber: 7 }),
      false
    )
  })

  it('does not read every progress row (O(1) path)', async () => {
    findEpisodeNumber.mockResolvedValue(1)
    upsertProgress.mockResolvedValue({ animeId: 2 })
    await watchProgressService.upsert('u1', {
      animeId: 2,
      episodeId: 20,
      progressSeconds: 10,
    })
    expect(getProgress).not.toHaveBeenCalled()
  })

  it('marks completed at 90 percent', async () => {
    findEpisodeNumber.mockResolvedValue(1)
    upsertProgress.mockResolvedValue({ animeId: 2 })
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
