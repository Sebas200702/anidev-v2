import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainRecording,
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

// Predicates become inspectable nodes so the filter branches can be asserted.
vi.mock('drizzle-orm', async (orig) => ({
  ...(await orig<typeof import('drizzle-orm')>()),
  and: (...conditions: unknown[]) => ({ and: conditions }),
  eq: (column: { name: string }, value: unknown) => ({
    eq: [column.name, value],
  }),
}))

const { userListRepository } = await import('@user/repositories/user-list')
const { watchProgressRepository } = await import(
  '@user/repositories/watch-progress'
)

const listRow = {
  userId: 'u1',
  animeId: 1,
  status: 'watching',
  isFavorite: false,
  score: null,
  addedAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-02T00:00:00Z'),
}

const progressRow = {
  userId: 'u1',
  animeId: 1,
  episodeId: 101,
  episodeNumber: 3,
  progressSeconds: 10,
  durationSeconds: null,
  completed: false,
  watchedAt: new Date('2026-03-01T10:00:00Z'),
  updatedAt: new Date('2026-03-01T10:00:00Z'),
}

beforeEach(() => {
  vi.clearAllMocks()
  select.mockReturnValue(chainResolving([]))
  insert.mockReturnValue(chainResolving([]))
  deleteFn.mockReturnValue(chainResolving([]))
})

describe('userListRepository', () => {
  const whereFor = async (filters?: {
    status?: string
    isFavorite?: boolean
  }) => {
    const { chain, calls } = chainRecording([listRow])
    select.mockReturnValue(chain)
    const rows = await userListRepository.getUserList('u1', filters)
    expect(rows).toEqual([listRow])
    return calls.where?.[0]
  }

  it('scopes the query to the user when no filter is given', async () => {
    expect(await whereFor()).toEqual({
      and: [{ eq: ['user_id', 'u1'] }],
    })
  })

  it('adds the status predicate', async () => {
    expect(await whereFor({ status: 'completed' })).toEqual({
      and: [{ eq: ['user_id', 'u1'] }, { eq: ['status', 'completed'] }],
    })
  })

  it('adds the isFavorite predicate, including false', async () => {
    expect(await whereFor({ isFavorite: false })).toEqual({
      and: [{ eq: ['user_id', 'u1'] }, { eq: ['is_favorite', false] }],
    })
  })

  it('combines both predicates', async () => {
    expect(await whereFor({ status: 'watching', isFavorite: true })).toEqual({
      and: [
        { eq: ['user_id', 'u1'] },
        { eq: ['status', 'watching'] },
        { eq: ['is_favorite', true] },
      ],
    })
  })

  it('upserts entry with a null score by default', async () => {
    const { chain, calls } = chainRecording([listRow])
    insert.mockReturnValue(chain)
    const row = await userListRepository.upsertUserList('u1', {
      animeId: 1,
      status: 'watching',
      isFavorite: false,
    } as never)
    expect(row.animeId).toBe(1)
    expect(calls.values?.[0]).toEqual({
      userId: 'u1',
      animeId: 1,
      status: 'watching',
      isFavorite: false,
      score: null,
      episodesWatched: null,
    })
  })

  it('sets episodesWatched only when the caller sends it', async () => {
    const onConflictDoUpdate = vi.fn().mockReturnValue(chainResolving([{}]))
    const values = vi.fn().mockReturnValue({ onConflictDoUpdate })
    insert.mockReturnValue({ values })
    await userListRepository.upsertUserList('u1', {
      animeId: 1,
      episodesWatched: 12,
    })
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ episodesWatched: 12 })
    )
    expect(onConflictDoUpdate.mock.calls[0][0].set).toHaveProperty(
      'episodesWatched',
      12
    )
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
    expect(set).not.toHaveProperty('episodesWatched')
  })

  it('deletes and returns snapshot or null', async () => {
    deleteFn.mockReturnValue(chainResolving([listRow]))
    expect(await userListRepository.deleteUserList('u1', 1)).toEqual(listRow)

    deleteFn.mockReturnValue(chainResolving([]))
    expect(await userListRepository.deleteUserList('u1', 2)).toBeNull()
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
      } as never)
    ).rejects.toBeInstanceOf(InfraError)
    deleteFn.mockImplementation(throwOnQuery)
    await expect(
      userListRepository.deleteUserList('u1', 1)
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('watchProgressRepository', () => {
  it('returns the user progress rows with dates intact', async () => {
    const { chain, calls } = chainRecording([progressRow])
    select.mockReturnValue(chain)
    const rows = await watchProgressRepository.getWatchProgress('u1')
    expect(rows).toEqual([progressRow])
    expect(rows[0].watchedAt).toBeInstanceOf(Date)
    expect(calls.where?.[0]).toEqual({ eq: ['user_id', 'u1'] })
  })

  it('upserts progress writing the numeric episodeId', async () => {
    const { chain, calls } = chainRecording([progressRow])
    insert.mockReturnValue(chain)
    const row = await watchProgressRepository.upsertWatchProgress(
      'u1',
      {
        animeId: 1,
        episodeId: 101,
        episodeNumber: 3,
        progressSeconds: 10,
      },
      false
    )
    expect(row.episodeId).toBe(101)
    expect(calls.values?.[0]).toMatchObject({
      userId: 'u1',
      animeId: 1,
      episodeId: 101,
      episodeNumber: 3,
      progressSeconds: 10,
      durationSeconds: null,
      completed: false,
    })
    expect(calls.values?.[0]).toMatchObject({ watchedAt: expect.any(Date) })
  })

  it('defaults episodeNumber to 1 and keeps the duration', async () => {
    const { chain, calls } = chainRecording([progressRow])
    insert.mockReturnValue(chain)
    await watchProgressRepository.upsertWatchProgress(
      'u1',
      { animeId: 1, episodeId: 101, progressSeconds: 95, durationSeconds: 100 },
      true
    )
    expect(calls.values?.[0]).toMatchObject({
      episodeNumber: 1,
      durationSeconds: 100,
      completed: true,
    })
    expect(calls.onConflictDoUpdate?.[0]).toHaveProperty('setWhere')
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
        { animeId: 1, episodeId: 101, progressSeconds: 10 },
        false
      )
    ).rejects.toBeInstanceOf(InfraError)
  })
})
