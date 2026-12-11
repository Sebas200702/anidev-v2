/**
 * Unit tests for the additive music-list params used by home discovery:
 * the `popularity` sort and the `yearFrom` / `yearTo` era range.
 *
 * @module domains/music/__tests__/repositories/music-list-discovery-params
 * @remarks
 * Validates generated SQL offline via Drizzle `.toSQL()` (no DB connection).
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    APP_BASE_URL: 'http://localhost',
  },
}))

const { and } = await import('drizzle-orm')
const { db } = await import('@db/client')
const { music } = await import('@db/schemas/music')
const { buildMusicListSort } = await import(
  '@music/repositories/music-list/sort'
)
const { buildMusicListFilters } = await import(
  '@music/repositories/music-list/filters'
)
const { mapMusicListFilters } = await import(
  '@music/mappers/music-filters/mapper'
)
const { musicListRequestSchema } = await import(
  '@music/schemas/music-list-schema'
)

const orderSql = (filters: Parameters<typeof buildMusicListSort>[0]) =>
  db
    .select()
    .from(music)
    .orderBy(...buildMusicListSort(filters))
    .toSQL()
    .sql.toLowerCase()

const whereSql = (filters: Parameters<typeof buildMusicListFilters>[0]) => {
  const { sql, params } = db
    .select()
    .from(music)
    .where(and(...buildMusicListFilters(filters)))
    .toSQL()
  return { sql: sql.slice(sql.indexOf(' where ')), params }
}

describe('music list — popularity sort', () => {
  it('orders by the members of the theme anime, unknown last', () => {
    expect(orderSql({ sort: 'popularity' })).toMatch(
      /max\("anime"\."members"\)[\s\S]*\) desc nulls last, "music"\."id" asc/
    )
  })
})

describe('music list — year range', () => {
  it('bounds the release date as a half-open era range', () => {
    const { sql, params } = whereSql({ yearFrom: 2000, yearTo: 2012 })

    expect(sql).toMatch(/"release_date" >= \$\d+/)
    expect(sql).toMatch(/"release_date" < \$\d+/)
    expect(params).toEqual(expect.arrayContaining(['2000-01-01', '2013-01-01']))
  })

  it('passes the range through the filter mapper', () => {
    const filters = mapMusicListFilters({
      page: 1,
      limit: 10,
      yearFrom: 2020,
    })

    expect(filters).toMatchObject({ yearFrom: 2020 })
  })

  it('validates the range and the new sort at the request edge', () => {
    const ok = musicListRequestSchema.safeParse({
      query: { sort: 'popularity', yearFrom: '2013', yearTo: '2019' },
    })
    const reversed = musicListRequestSchema.safeParse({
      query: { yearFrom: '2020', yearTo: '2010' },
    })

    expect(ok.success).toBe(true)
    expect(reversed.success).toBe(false)
  })
})
