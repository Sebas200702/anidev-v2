/**
 * Unit tests for {@link searchQueryStatsRepository}: upsert counter, run
 * lookup and trending list.
 *
 * @module domains/search/__tests__/repositories/search-query-stats-repository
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
  const calls: string[] = []
  const chain: unknown = new Proxy(() => {}, {
    get(_target, prop) {
      if (prop === 'then') {
        return (resolve: (v: unknown) => void, reject: (e: unknown) => void) =>
          state.result.then(resolve, reject)
      }
      return () => {
        calls.push(String(prop))
        return chain
      }
    },
  })
  return { state, calls, chain }
})
vi.mock('@db/client', () => ({
  db: { insert: () => chain, select: () => chain },
}))

const { searchQueryStatsRepository: repo } = await import(
  '@search/repositories/search-query-stats'
)

const resolveWith = (value: unknown) => {
  state.result = Promise.resolve(value)
}
const rejectWith = () => {
  state.result = Promise.reject(new Error('boom'))
  state.result.catch(() => {})
}

describe('searchQueryStatsRepository', () => {
  beforeEach(() => {
    calls.length = 0
    resolveWith([])
  })

  it('upserts a path and returns its run count', async () => {
    resolveWith([{ runs: 3 }])

    await expect(repo.increment('/search/anime/q-x')).resolves.toBe(3)
    expect(calls).toEqual(['values', 'onConflictDoUpdate', 'returning'])
  })

  it('returns 0 when the upsert returns no row', async () => {
    await expect(repo.increment('/search')).resolves.toBe(0)
  })

  it('reads the run count, 0 for an unseen path', async () => {
    resolveWith([{ runs: 9 }])
    await expect(repo.getRuns('/search/a')).resolves.toBe(9)
    expect(calls).toEqual(['from', 'where', 'limit'])

    resolveWith([])
    await expect(repo.getRuns('/search/b')).resolves.toBe(0)
  })

  it('lists the top searches since a date', async () => {
    const rows = [{ path: '/search/anime/q-one', runs: 5 }]
    resolveWith(rows)

    await expect(
      repo.listTopSince({ since: new Date(0), minRuns: 2, limit: 10 })
    ).resolves.toEqual(rows)
    expect(calls).toEqual(['from', 'where', 'orderBy', 'limit'])
  })

  it.each([
    ['increment', () => repo.increment('/x'), '[INCREMENT_SEARCH_QUERY_STATS]'],
    ['getRuns', () => repo.getRuns('/x'), '[GET_SEARCH_QUERY_RUNS]'],
    [
      'listTopSince',
      () => repo.listTopSince({ since: new Date(0), minRuns: 1, limit: 1 }),
      '[LIST_TRENDING_SEARCHES]',
    ],
  ] as const)('%s wraps failures in %s', async (_name, run, tag) => {
    rejectWith()

    const error = await run().catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(InfraError)
    expect((error as Error).message).toContain(tag)
  })
})
