/**
 * Browse mode, filters and sorts of the character search repository.
 *
 * @module domains/people/__tests__/repositories/character-search-filters
 * @remarks Rendered offline with `PgDialect` (no DB connection).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('@db/client', () => ({ db: { execute } }))

const { characterSearchRepository } = await import(
  '@people/repositories/character-search'
)
const { PgDialect } = await import('drizzle-orm/pg-core')

const lastSql = () => new PgDialect().sqlToQuery(execute.mock.calls.at(-1)?.[0])
const page = { page: 2, limit: 10 }

beforeEach(() => {
  vi.clearAllMocks()
  execute.mockResolvedValue({ rows: [] })
})

describe('characterSearchRepository browse mode (no query)', () => {
  it('lists the most favorited characters, floored, without a name match', async () => {
    await characterSearchRepository.search(page)
    const { sql, params } = lastSql()
    expect(sql).not.toMatch(/ilike/i)
    expect(sql).toMatch(/order by "character"\."favorites" desc nulls last/i)
    expect(sql).toContain('NOT IN')
    expect(params).toEqual(expect.arrayContaining(['Rx - Hentai', 10]))
  })

  it('orders by name when asked', async () => {
    await characterSearchRepository.search({ ...page, sort: 'name' })
    expect(lastSql().sql).toMatch(
      /order by "character"\."name", "character"\."mal_id"/i
    )
  })

  it('filters by role in a non-adult anime and by dub language', async () => {
    await characterSearchRepository.search({
      ...page,
      role: ['Main'],
      language: ['English', 'French'],
    })
    const { sql, params } = lastSql()
    expect(sql).toContain('anime_character')
    expect(sql).toContain('character_voice_actor')
    expect(params).toEqual(
      expect.arrayContaining(['Main', 'English', 'French'])
    )
  })

  it('counts with the same filters', async () => {
    execute.mockResolvedValue({ rows: [{ total: 3 }] })
    expect(
      await characterSearchRepository.count({ language: ['Japanese'] })
    ).toBe(3)
    const { sql, params } = lastSql()
    expect(sql).toMatch(/count\(\*\)/i)
    expect(sql).not.toMatch(/ilike/i)
    expect(params).toContain('Japanese')
  })
})

describe('characterSearchRepository text mode with filters', () => {
  it('applies the filters inside the candidates and the count', async () => {
    await characterSearchRepository.search({
      ...page,
      query: 'luffy',
      role: ['Supporting'],
    })
    expect(lastSql().params).toContain('Supporting')
    await characterSearchRepository.count({ query: 'luffy', role: ['Main'] })
    const { sql, params } = lastSql()
    expect(sql).toMatch(/ilike/i)
    expect(params).toContain('Main')
  })

  it('still counts from a bare query string', async () => {
    execute.mockResolvedValue({ rows: [{ total: 2 }] })
    expect(await characterSearchRepository.count('luffy')).toBe(2)
  })

  it('scores every tier when the order is not relevance', async () => {
    await characterSearchRepository.search({
      ...page,
      query: 'luffy',
      sort: 'favorites',
    })
    const { sql, params } = lastSql()
    expect(sql).toMatch(/order by "character"\."favorites" desc nulls last/i)
    expect(params).toContain(2_147_483_647)
  })

  it('keeps the page window for relevance', async () => {
    await characterSearchRepository.search({ ...page, query: 'luffy' })
    const { sql, params } = lastSql()
    expect(sql).toMatch(/order by candidates\.tier/i)
    expect(params).toContain(20)
  })
})
