/**
 * Browse mode, filters and sorts of the person (staff) search repository.
 *
 * @module domains/people/__tests__/repositories/person-search-filters
 * @remarks Rendered offline with `PgDialect` (no DB connection).
 */
import { describe, expect, it, vi } from 'vitest'
import { createSqlProbe } from '@/test-utils/sql-probe'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('@db/client', () => ({ db: { execute } }))

const { personSearchRepository } = await import(
  '@people/repositories/person-search'
)
const lastSql = createSqlProbe(execute)
const page = { page: 3, limit: 10 }

describe('personSearchRepository browse mode (no query)', () => {
  it('counts credits only for the favorites that reach the first pages', async () => {
    await personSearchRepository.search(page)
    const { sql, params } = lastSql()
    expect(sql).not.toMatch(/ilike|search_fold|person_stats/i)
    expect(sql).toMatch(/"staff"\."favorites" >= cutoff\.favorites/i)
    expect(sql).toMatch(/order by "staff"\."favorites" desc nulls last/i)
    expect(params).toEqual(expect.arrayContaining([29, 10, 20]))
  })

  it('reads the one aggregate for deep pages, no name match', async () => {
    await personSearchRepository.search({ page: 900, limit: 10 })
    const { sql, params } = lastSql()
    expect(sql).not.toMatch(/ilike|search_fold/i)
    expect(sql).toMatch(/^\s*with person_stats as/i)
    expect(sql).toMatch(/order by "staff"\."favorites" desc nulls last/i)
    expect(params).toEqual(expect.arrayContaining([10, 8990]))
  })

  it('orders by name when asked', async () => {
    await personSearchRepository.search({ ...page, sort: 'name' })
    expect(lastSql().sql).toMatch(
      /order by "staff"\."name", "staff"\."mal_id"/i
    )
  })

  it('splits voice actors from staff like the search card', async () => {
    await personSearchRepository.search({ ...page, kind: 'voice-actor' })
    const voice = lastSql().sql
    expect(voice).toMatch(/> 0 and/i)
    expect(voice).not.toMatch(/not \(/i)
    await personSearchRepository.search({ ...page, kind: 'staff' })
    expect(lastSql().sql).toMatch(/not \(/i)
  })

  it('filters by dub language and birth decade', async () => {
    await personSearchRepository.search({
      ...page,
      language: ['English'],
      decade: 1990,
    })
    const { sql, params } = lastSql()
    expect(sql).toContain('character_voice_actor')
    expect(sql).toContain('birthday')
    expect(params).toEqual(expect.arrayContaining(['English', 1990, 1999]))
  })

  it('counts with the same filters', async () => {
    execute.mockResolvedValue({ rows: [{ total: 7 }] })
    expect(
      await personSearchRepository.count({ kind: 'staff', decade: 1980 })
    ).toBe(7)
    const { sql, params } = lastSql()
    expect(sql).toMatch(/count\(\*\)/i)
    expect(params).toEqual(expect.arrayContaining([1980, 1989]))
  })
})

describe('personSearchRepository text mode', () => {
  it('ranks by match closeness for relevance, with per-row metrics', async () => {
    await personSearchRepository.search({ ...page, query: 'kana hanazawa' })
    const { sql, params } = lastSql()
    expect(sql).toMatch(/search_fold\("staff"\."name"\) LIKE/)
    expect(sql).toMatch(/similarity\(/i)
    expect(sql).not.toMatch(/person_stats/i)
    expect(params).toEqual(expect.arrayContaining(['%kana%', '%hanazawa%']))
  })

  it('applies filters and other sorts alongside the name match', async () => {
    await personSearchRepository.search({
      ...page,
      query: 'kana',
      kind: 'voice-actor',
      sort: 'favorites',
    })
    const { sql } = lastSql()
    expect(sql).toMatch(/search_fold\("staff"\."name"\) LIKE/)
    expect(sql).toMatch(/order by "staff"\."favorites" desc nulls last/i)
  })

  it('still counts from a bare query string', async () => {
    execute.mockResolvedValue({ rows: [{ total: 4 }] })
    expect(await personSearchRepository.count('kana')).toBe(4)
    expect(lastSql().sql).toMatch(/search_fold\("staff"\."name"\) LIKE/)
  })
})
