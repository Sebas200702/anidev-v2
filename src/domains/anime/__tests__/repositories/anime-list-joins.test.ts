/**
 * The genre filter is a semi-join: no row-multiplying joins, no DISTINCT.
 *
 * @module domains/anime/__tests__/repositories/anime-list-joins
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const m = vi.hoisted(() => {
  const calls: string[] = []
  const chain = (rows: unknown[], kind: string): unknown => {
    calls.push(kind)
    const proxy: unknown = new Proxy(() => {}, {
      get(_t, prop: string) {
        if (prop === 'then') {
          return (resolve: (v: unknown) => void) => resolve(rows)
        }
        return () => {
          if (prop === 'leftJoin') calls.push('leftJoin')
          return proxy
        }
      },
    })
    return proxy
  }
  return {
    calls,
    select: vi.fn((): unknown =>
      chain([{ anime: { malId: 1 }, count: 1 }], 'select')
    ),
    selectDistinct: vi.fn((): unknown =>
      chain([{ anime: { malId: 1 }, count: 1 }], 'selectDistinct')
    ),
  }
})
vi.mock('@db/client', () => ({
  db: { select: m.select, selectDistinct: m.selectDistinct },
}))

const { animeListRepository } = await import('@anime/repositories/anime-list')

const base = { page: 1, limit: 10, parentalVariant: 'full' as const }

beforeEach(() => {
  m.calls.length = 0
})

describe('animeListRepository genre filter', () => {
  it('uses a plain select without a genre filter', async () => {
    await animeListRepository.getAnimeList(base)
    expect(m.calls).toEqual(['select'])
  })

  it('resolves genre names, then filters without joins or DISTINCT', async () => {
    await animeListRepository.getAnimeList({ ...base, genre: ['Action'] })
    expect(m.calls).toEqual(['select', 'select'])
  })

  it('counts rows without joins or countDistinct for a genre filter', async () => {
    await animeListRepository.getAnimeListCount({
      parentalVariant: 'full',
      genre: ['Action'],
    })
    expect(m.calls).toEqual(['select', 'select'])
  })
})
