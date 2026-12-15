/**
 * SQL-generation tests of the advanced music list filters (`year`,
 * `provider`) and sorts (`relevance`, `year`, `title`).
 *
 * @module domains/music/__tests__/repositories/music-list-advanced-filters
 * @remarks Rendered offline with the Drizzle query builder (no DB connection).
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { and } = await import('drizzle-orm')
const { db } = await import('@db/client')
const { music } = await import('@db/schemas/music')
const { buildMusicListFilters, buildMusicListSort } = await import(
  '@music/repositories/music-list'
)

type FilterParams = Parameters<typeof buildMusicListFilters>[0]

const whereSql = (filters: FilterParams) =>
  db
    .select()
    .from(music)
    .where(and(...buildMusicListFilters(filters)))
    .toSQL()

const orderSql = (filters: Parameters<typeof buildMusicListSort>[0]) =>
  db
    .select()
    .from(music)
    .orderBy(...buildMusicListSort(filters))
    .toSQL().sql

describe('buildMusicListFilters — year', () => {
  it('bounds release_date to the year (index-friendly range)', () => {
    const { sql, params } = whereSql({ year: 2019 })
    expect(sql).toMatch(/"music"\."release_date" >= \$\d+/)
    expect(sql).toMatch(/"music"\."release_date" < \$\d+/)
    expect(params).toContain('2019-01-01')
    expect(params).toContain('2020-01-01')
  })
})

describe('buildMusicListFilters — provider', () => {
  it('keeps themes with a link on any given provider', () => {
    const { sql, params } = whereSql({ provider: ['spotify', 'amazon'] })
    expect(sql).toMatch(
      /"music"\."id" in \(select "music_id" from "music_stream" where "music_stream"\."provider" in \(\$\d+, \$\d+\)\)/
    )
    expect(params).toEqual(expect.arrayContaining(['spotify', 'amazon']))
  })

  it('ignores an empty provider list', () => {
    expect(whereSql({ provider: [] }).sql).not.toContain('music_stream')
  })

  it('keeps the parental floor alongside the new filters', () => {
    const { sql } = whereSql({ year: 2000, provider: ['apple'] })
    expect(sql).toContain('"music"."is_safe"')
  })
})

describe('buildMusicListSort — sort', () => {
  it('keeps the id order of a browse list without sort', () => {
    expect(orderSql({})).toMatch(/order by "music"\."id" asc$/)
  })

  it('falls back to the id order for relevance without a query', () => {
    expect(orderSql({ sort: 'relevance' })).toMatch(
      /order by "music"\."id" asc$/
    )
  })

  it('ranks a search by relevance when sort is relevance or absent', () => {
    const ranked = /order by \(case when [\s\S]* else 4 end\) asc/i
    expect(orderSql({ query: 'Yuusha' })).toMatch(ranked)
    expect(orderSql({ query: 'Yuusha', sort: 'relevance' })).toMatch(ranked)
  })

  it('orders by newest release first, undated last', () => {
    expect(orderSql({ sort: 'year', query: 'Yuusha' })).toMatch(
      /order by "music"\."release_date" desc nulls last, "music"\."id" asc$/
    )
  })

  it('orders by title alphabetically, blank or untitled last', () => {
    expect(orderSql({ sort: 'title' })).toMatch(
      /order by nullif\(btrim\("music"\."title"\), ''\) asc nulls last, "music"\."id" asc$/
    )
  })
})
