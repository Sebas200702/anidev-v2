/**
 * The genre joins (and the DISTINCT they require) only run for genre filters.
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

describe('animeListRepository genre joins', () => {
  it('skips the joins and DISTINCT without a genre filter', async () => {
    await animeListRepository.getAnimeList(base)
    expect(m.calls).toEqual(['select'])
  })

  it('joins anime_genre and genre with DISTINCT for a genre filter', async () => {
    await animeListRepository.getAnimeList({ ...base, genre: ['Action'] })
    expect(m.calls).toEqual(['selectDistinct', 'leftJoin', 'leftJoin'])
  })

  it('counts without joins unless filtering by genre', async () => {
    await animeListRepository.getAnimeListCount({ parentalVariant: 'full' })
    expect(m.calls).toEqual(['select'])
    m.calls.length = 0
    await animeListRepository.getAnimeListCount({
      parentalVariant: 'full',
      genre: ['Action'],
    })
    expect(m.calls).toEqual(['select', 'leftJoin', 'leftJoin'])
  })
})
