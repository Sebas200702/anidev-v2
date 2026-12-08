import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select, insert, deleteFn } = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  deleteFn: vi.fn(),
}))
vi.mock('@db/client', () => ({ db: { select, insert, delete: deleteFn } }))

const { userListRepository } = await import('@user/repositories/user-list')
const { watchProgressRepository } = await import(
  '@user/repositories/watch-progress'
)

beforeEach(() => {
  vi.clearAllMocks()
  select.mockReturnValue(chainResolving([]))
  insert.mockReturnValue(chainResolving([]))
  deleteFn.mockReturnValue(chainResolving([]))
})

describe('userListRepository', () => {
  it('returns list', async () => {
    select.mockReturnValue(chainResolving([{ animeId: 1 }]))
    const rows = await userListRepository.getUserList('u1')
    expect(Array.isArray(rows)).toBe(true)
  })

  it('upserts entry', async () => {
    insert.mockReturnValue(
      chainResolving([
        {
          userId: 'u1',
          animeId: 1,
          status: 'watching',
          isFavorite: false,
          score: null,
          addedAt: new Date(),
          updatedAt: new Date(),
        },
      ])
    )
    const row = await userListRepository.upsertUserList('u1', {
      animeId: 1,
      status: 'watching',
      isFavorite: false,
    } as any)
    expect(row.animeId).toBe(1)
  })

  it('partial upsert only sets the provided fields', async () => {
    const onConflictDoUpdate = vi.fn().mockReturnValue(chainResolving([{}]))
    const values = vi.fn().mockReturnValue({ onConflictDoUpdate })
    insert.mockReturnValue({ values })
    await userListRepository.upsertUserList('u1', { animeId: 1, score: 8 })
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'plan_to_watch', isFavorite: false })
    )
    const { set } = onConflictDoUpdate.mock.calls[0][0]
    expect(set).toHaveProperty('score', 8)
    expect(set).not.toHaveProperty('status')
    expect(set).not.toHaveProperty('isFavorite')
  })

  it('deletes and returns snapshot or null', async () => {
    deleteFn.mockReturnValue(
      chainResolving([
        {
          userId: 'u1',
          animeId: 1,
          status: 'watching',
          isFavorite: false,
          score: null,
          addedAt: new Date(),
          updatedAt: new Date(),
        },
      ])
    )
    const snap = await userListRepository.deleteUserList('u1', 1)
    expect(snap).not.toBeNull()

    deleteFn.mockReturnValue(chainResolving([]))
    const none = await userListRepository.deleteUserList('u1', 2)
    expect(none).toBeNull()
  })

  it('wraps errors', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(userListRepository.getUserList('u1')).rejects.toBeInstanceOf(
      InfraError
    )
    insert.mockImplementation(throwOnQuery)
    await expect(
      userListRepository.upsertUserList('u1', {
        animeId: 1,
        status: 'watching',
        isFavorite: false,
      } as any)
    ).rejects.toBeInstanceOf(InfraError)
    deleteFn.mockImplementation(throwOnQuery)
    await expect(
      userListRepository.deleteUserList('u1', 1)
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('watchProgressRepository', () => {
  it('returns progress list', async () => {
    select.mockReturnValue(chainResolving([{ animeId: 1 }]))
    const rows = await watchProgressRepository.getWatchProgress('u1')
    expect(Array.isArray(rows)).toBe(true)
  })

  it('upserts progress', async () => {
    insert.mockReturnValue(
      chainResolving([
        {
          userId: 'u1',
          animeId: 1,
          episodeId: 5,
          progressSeconds: 10,
          durationSeconds: null,
          completed: false,
          updatedAt: new Date(),
        },
      ])
    )
    const row = await watchProgressRepository.upsertWatchProgress(
      'u1',
      { animeId: 1, episodeId: 5, progressSeconds: 10 },
      false
    )
    expect(row.animeId).toBe(1)
  })

  it('returns the stored row when the atomic rule rejects the write', async () => {
    insert.mockReturnValue(chainResolving([]))
    select.mockReturnValue(
      chainResolving([{ animeId: 1, episodeId: 5, progressSeconds: 600 }])
    )
    const row = await watchProgressRepository.upsertWatchProgress(
      'u1',
      { animeId: 1, episodeId: 5, progressSeconds: 0 },
      false
    )
    expect(row.progressSeconds).toBe(600)
  })

  it('looks up a single episode row and its catalog number', async () => {
    select.mockReturnValue(chainResolving([{ episodeId: 5, number: 3 }]))
    expect(
      await watchProgressRepository.getWatchProgressByEpisode('u1', 5)
    ).toMatchObject({ episodeId: 5 })
    expect(await watchProgressRepository.findEpisodeNumber(1, 5)).toBe(3)
    select.mockReturnValue(chainResolving([]))
    expect(
      await watchProgressRepository.findEpisodeNumber(1, 9)
    ).toBeUndefined()
  })

  it('maps FK violations to 404 domain errors', async () => {
    const fk = (constraint: string) => () => {
      throw Object.assign(new Error('query failed'), {
        cause: { code: '23503', constraint },
      })
    }
    insert.mockImplementation(fk('watch_progress_episode_id_episode_id_fk'))
    await expect(
      watchProgressRepository.upsertWatchProgress(
        'u1',
        { animeId: 1, episodeId: 5, progressSeconds: 1 },
        false
      )
    ).rejects.toMatchObject({ code: 'EPISODE_NOT_FOUND' })
    insert.mockImplementation(fk('watch_progress_anime_id_anime_mal_id_fk'))
    await expect(
      watchProgressRepository.upsertWatchProgress(
        'u1',
        { animeId: 1, episodeId: 5, progressSeconds: 1 },
        false
      )
    ).rejects.toMatchObject({ code: 'ANIME_NOT_FOUND' })
    insert.mockImplementation(fk('user_anime_list_anime_id_anime_mal_id_fk'))
    await expect(
      userListRepository.upsertUserList('u1', { animeId: 1 })
    ).rejects.toMatchObject({ code: 'ANIME_NOT_FOUND' })
  })

  it('wraps errors', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      watchProgressRepository.getWatchProgress('u1')
    ).rejects.toBeInstanceOf(InfraError)
    insert.mockImplementation(throwOnQuery)
    await expect(
      watchProgressRepository.upsertWatchProgress(
        'u1',
        { animeId: 1, episodeId: 5, progressSeconds: 10 },
        false
      )
    ).rejects.toBeInstanceOf(InfraError)
  })
})
