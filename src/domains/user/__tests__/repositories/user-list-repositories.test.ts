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

/** Chain that records the arguments of every call and resolves to `value`. */
const recordingChain = <T>(value: T) => {
  const calls: Record<string, unknown[]> = {}
  const chain: unknown = new Proxy(() => {}, {
    get(_target, prop: string) {
      if (prop === 'then') {
        return (resolve: (v: T) => void, reject: (e: unknown) => void) =>
          Promise.resolve(value).then(resolve, reject)
      }
      return (...args: unknown[]) => {
        calls[prop] = args
        return chain
      }
    },
  })
  return { chain, calls }
}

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
    const { chain, calls } = recordingChain([listRow])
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
    const { chain, calls } = recordingChain([listRow])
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
    })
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
    const { chain, calls } = recordingChain([progressRow])
    select.mockReturnValue(chain)
    const rows = await watchProgressRepository.getWatchProgress('u1')
    expect(rows).toEqual([progressRow])
    expect(rows[0].watchedAt).toBeInstanceOf(Date)
    expect(calls.where?.[0]).toEqual({ eq: ['user_id', 'u1'] })
  })

  it('upserts progress writing the numeric episodeId', async () => {
    const { chain, calls } = recordingChain([progressRow])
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
    expect((calls.values?.[0] as { watchedAt: Date }).watchedAt).toBeInstanceOf(
      Date
    )
  })

  it('defaults episodeNumber to 1 and keeps the duration', async () => {
    const { chain, calls } = recordingChain([progressRow])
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
    const { set } = calls.onConflictDoUpdate?.[0] as {
      set: Record<string, unknown>
    }
    expect(set).toMatchObject({ episodeNumber: 1, completed: true })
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
