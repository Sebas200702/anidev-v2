/**
 * Unit tests for {@link artistSearchRepository}: page query shape, count
 * fallback and tagged failures.
 *
 * @module domains/music/__tests__/repositories/artist-search-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { state, calls, chain } = vi.hoisted(() => {
  const state: { result: Promise<unknown> } = {
    result: Promise.resolve([]),
  }
  const calls: { name: string; args: unknown[] }[] = []
  const chain: unknown = new Proxy(() => {}, {
    get(_target, prop) {
      if (prop === 'then') {
        return (resolve: (v: unknown) => void, reject: (e: unknown) => void) =>
          state.result.then(resolve, reject)
      }
      return (...args: unknown[]) => {
        calls.push({ name: String(prop), args })
        return chain
      }
    },
  })
  return { state, calls, chain }
})
vi.mock('@db/client', () => ({ db: { select: () => chain } }))
vi.mock('@music/repositories/safe-music', async () => {
  const { sql } = await import('drizzle-orm')
  return { safeMusicFilter: () => sql`safe_music_floor` }
})

const { artistSearchRepository: repo } = await import(
  '@music/repositories/artist-search'
)

const resolveWith = (value: unknown) => {
  state.result = Promise.resolve(value)
}
const rejectWith = () => {
  state.result = Promise.reject(new Error('boom'))
  state.result.catch(() => {})
}
const argsOf = (name: string) =>
  calls.findLast((call) => call.name === name)?.args

describe('artistSearchRepository.search', () => {
  beforeEach(() => {
    calls.length = 0
    resolveWith([])
  })

  it('returns one grouped, paginated page of artists', async () => {
    const rows = [{ id: 1, name: 'LiSA', malId: 5, songs: 9, anime: 4 }]
    resolveWith(rows)

    await expect(
      repo.search({
        page: 3,
        limit: 20,
        query: 'lisa',
        type: 'OP',
        provider: ['spotify'],
        sort: 'name',
      })
    ).resolves.toEqual(rows)

    const names = calls.map(({ name }) => name)
    expect(names.slice(-3)).toEqual(['orderBy', 'limit', 'offset'])
    expect(names).toEqual(expect.arrayContaining(['groupBy', 'having']))
    expect(argsOf('limit')).toEqual([20])
    expect(argsOf('offset')).toEqual([40])
  })

  it('returns [] when nothing matches (browse mode)', async () => {
    await expect(repo.search({ page: 1, limit: 10 })).resolves.toEqual([])
    expect(argsOf('where')).toEqual([undefined])
    expect(argsOf('offset')).toEqual([0])
  })

  it('wraps failures in [SEARCH_ARTISTS]', async () => {
    rejectWith()

    const error = await repo
      .search({ page: 1, limit: 10 })
      .catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(InfraError)
    expect((error as Error).message).toContain('[SEARCH_ARTISTS]')
  })
})

describe('artistSearchRepository.count', () => {
  beforeEach(() => {
    calls.length = 0
    resolveWith([])
  })

  it('counts the grouped matches', async () => {
    resolveWith([{ value: 42 }])

    await expect(repo.count({ query: 'lisa', minSongs: 2 })).resolves.toBe(42)
    expect(calls.map(({ name }) => name)).toContain('as')
  })

  it('returns 0 without rows', async () => {
    await expect(repo.count({})).resolves.toBe(0)
  })

  it('wraps failures in [COUNT_ARTISTS]', async () => {
    rejectWith()

    await expect(repo.count({})).rejects.toThrow('[COUNT_ARTISTS]')
  })
})
