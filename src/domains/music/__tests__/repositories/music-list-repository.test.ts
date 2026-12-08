/**
 * Unit tests for the music list query: wildcard escaping, empty search terms
 * and deterministic ordering.
 *
 * @module domains/music/__tests__/repositories/music-list-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { and } = await import('drizzle-orm')
const { db } = await import('@db/client')
const { music } = await import('@db/schemas/music')
const { buildMusicListFilters } = await import('@music/repositories/music-list')

const toSql = (filters: ReturnType<typeof buildMusicListFilters>) =>
  db
    .select()
    .from(music)
    .where(and(...filters))
    .toSQL()

describe('buildMusicListFilters — query', () => {
  it('matches nothing when the query normalizes to an empty string', () => {
    const { sql } = toSql(buildMusicListFilters({ query: '!!!' }))
    expect(sql).toContain('false')
    expect(sql).not.toContain('%%')
  })

  it('does not widen the anime-title branch with raw % or _', () => {
    const { params } = toSql(buildMusicListFilters({ query: 'a%b_c' }))
    expect(params).toContain('%a\\%b\\_c%')
    expect(params).not.toContain('%a%b_c%')
  })
})

describe('musicListRepository.getMusicList — ordering', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('orders deterministically before paginating', async () => {
    const calls: string[] = []
    const chain: unknown = new Proxy(() => {}, {
      get(_target, prop) {
        if (prop === 'then') {
          return (resolve: (v: unknown[]) => void) => resolve([])
        }
        return (...args: unknown[]) => {
          calls.push(String(prop))
          void args
          return chain
        }
      },
    })
    vi.doMock('@db/client', () => ({ db: { select: () => chain } }))
    const { musicListRepository } = await import(
      '@music/repositories/music-list'
    )

    await musicListRepository.getMusicList({ page: 2, limit: 5 } as never)

    expect(calls).toContain('orderBy')
    expect(calls.indexOf('orderBy')).toBeLessThan(calls.indexOf('limit'))
  })
})
