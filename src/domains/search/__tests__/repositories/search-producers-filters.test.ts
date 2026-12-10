/**
 * Tests for the browse mode, filters and sorts of
 * {@link searchProducersRepository}.
 *
 * @module domains/search/__tests__/repositories/search-producers-filters
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SQL } from 'drizzle-orm'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('@db/client', () => ({ db: { execute } }))

const { searchProducersRepository: repo } = await import(
  '@search/repositories/search-producers'
)
const { PgDialect } = await import('drizzle-orm/pg-core')

const render = (value: unknown) => new PgDialect().sqlToQuery(value as SQL)
const lastSql = () => render(execute.mock.calls.at(-1)?.[0])
const page = { page: 1, limit: 24 }

describe('searchProducersRepository browse and filters', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    execute.mockResolvedValue({ rows: [] })
  })

  it('browses studios without a text match, most titles first', async () => {
    for (const query of [undefined, '', '   ']) {
      await repo.getStudios({ ...page, query })
      const { sql } = lastSql()
      expect(sql).not.toContain('ILIKE')
      expect(sql).not.toContain('ranked')
      expect(sql).toContain(
        'WHERE t.producer_id IN (SELECT producer_id FROM works)'
      )
      expect(sql).toMatch(/ORDER BY w\.works desc, p\.mal_id asc/)
    }
  })

  it('keeps every credit role when role is omitted', async () => {
    await repo.getStudios({ ...page, query: 'mappa' })
    expect(lastSql().sql).not.toContain('ap.role IN')
    await repo.getStudios({ ...page, role: [] })
    expect(lastSql().sql).not.toContain('ap.role IN')
  })

  it('scopes studio credits to the requested roles', async () => {
    await repo.getStudios({ ...page, role: ['studio', 'licensor'] })
    const { sql, params } = lastSql()
    expect(sql).toMatch(/ap\.role IN \(\$\d+, \$\d+\)/)
    expect(params).toEqual(expect.arrayContaining(['studio', 'licensor']))
  })

  it('filters studios by min titles and founding decade', async () => {
    await repo.countStudios({ ...page, minTitles: 5, decade: 1990 })
    const { sql, params } = lastSql()
    expect(sql).toMatch(/WHERE w\.works >= \$\d+/)
    expect(sql).toMatch(
      /substring\(p\.established from \$\d+\)::int BETWEEN \$\d+ AND \$\d+/
    )
    expect(params).toEqual(expect.arrayContaining([5, 1990, 1999]))
  })

  it('sorts studios by titles, name or founding year', async () => {
    await repo.getStudios({ ...page, query: 'a', sort: 'titles' })
    expect(lastSql().sql).toMatch(/ORDER BY w\.works desc, p\.mal_id asc/)
    await repo.getStudios({ ...page, sort: 'name' })
    expect(lastSql().sql).toMatch(/ORDER BY lower\(n\.title\) asc, p\.mal_id/)
    await repo.getStudios({ ...page, sort: 'established' })
    expect(lastSql().sql).toMatch(
      /ORDER BY substring\(p\.established from \$\d+\)::int desc nulls last, w\.works desc/
    )
  })

  it('keeps relevance first when a studio query is given', async () => {
    await repo.getStudios({ ...page, query: 'a', sort: 'relevance' })
    expect(lastSql().sql).toMatch(/ORDER BY rk\.match_tier asc/)
  })

  it('browses magazines by manga count, scoping title classification', async () => {
    await repo.getMagazines({ ...page })
    const { sql } = lastSql()
    expect(sql).not.toContain('ILIKE')
    expect(sql).not.toContain('ranked')
    expect(sql).toContain(
      'WHERE t.producer_id IN (SELECT producer_id FROM works)'
    )
    expect(sql).toMatch(/ORDER BY w\.works desc, p\.mal_id asc/)
  })

  it('filters magazines by active publishing and min titles', async () => {
    await repo.countMagazines({
      ...page,
      query: 'jump',
      active: true,
      minTitles: 3,
    })
    const { sql, params } = lastSql()
    expect(sql).toMatch(
      /bool_or\(lower\(status\) IN \(\$\d+, \$\d+\)\) AS active/
    )
    expect(sql).toMatch(/WHERE w\.works >= \$\d+ AND w\.active/)
    expect(params).toEqual(
      expect.arrayContaining(['currently_publishing', 3, '%jump%'])
    )
    await repo.countMagazines({ ...page, active: false })
    expect(lastSql().sql).not.toContain('w.active')
  })

  it('sorts magazines by name', async () => {
    await repo.getMagazines({ ...page, query: 'jump', sort: 'name' })
    expect(lastSql().sql).toMatch(/ORDER BY lower\(n\.title\) asc, p\.mal_id/)
  })
})
