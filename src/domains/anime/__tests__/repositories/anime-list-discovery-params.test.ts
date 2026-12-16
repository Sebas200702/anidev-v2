/**
 * Unit tests for the additive anime-list params used by home discovery:
 * the `popularity` sort and the `yearFrom` / `yearTo` era range.
 *
 * @module domains/anime/__tests__/repositories/anime-list-discovery-params
 * @remarks
 * Validates generated SQL offline via Drizzle `.toSQL()` (no DB connection).
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { and } = await import('drizzle-orm')
const { db } = await import('@db/client')
const { anime } = await import('@db/schemas/anime')
const { buildAnimeListSort } = await import(
  '@anime/repositories/anime-list/sort'
)
const { buildAnimeListFilters } = await import(
  '@anime/repositories/anime-list/filters'
)
const { mapAnimeFilters } = await import('@anime/mappers/anime-filters')
const { animeListRequestSchema } = await import(
  '@anime/schemas/anime-list-schema'
)

const orderSql = (filters: Parameters<typeof buildAnimeListSort>[0]) =>
  db
    .select()
    .from(anime)
    .orderBy(...buildAnimeListSort(filters))
    .toSQL()
    .sql.toLowerCase()

const whereSql = (filters: Parameters<typeof buildAnimeListFilters>[0]) => {
  const { sql, params } = db
    .select()
    .from(anime)
    .where(and(...buildAnimeListFilters(filters)))
    .toSQL()
  return { sql: sql.slice(sql.indexOf(' where ')), params }
}

describe('anime list — popularity sort', () => {
  it('orders by members, most popular first, unknown last', () => {
    expect(orderSql({ sort: 'popularity' })).toMatch(
      /"members" desc nulls last, "anime"\."mal_id" asc/
    )
  })
})

describe('anime list — year range', () => {
  it('bounds the year on both ends', () => {
    const { sql, params } = whereSql({
      yearFrom: 2013,
      yearTo: 2019,
      parentalVariant: 'full',
    })

    expect(sql).toMatch(/"year" >= \$\d+/)
    expect(sql).toMatch(/"year" <= \$\d+/)
    expect(params).toEqual(expect.arrayContaining([2013, 2019]))
  })

  it('passes the range through the filter mapper', () => {
    const filters = mapAnimeFilters({
      page: 1,
      limit: 10,
      yearFrom: 2000,
      yearTo: 2012,
    })

    expect(filters).toMatchObject({ yearFrom: 2000, yearTo: 2012 })
  })

  it('rejects a range whose start is after its end', () => {
    const parsed = animeListRequestSchema.safeParse({
      query: { yearFrom: '2020', yearTo: '2010' },
    })

    expect(parsed.success).toBe(false)
  })

  it('accepts popularity sort with a range at the request edge', () => {
    const parsed = animeListRequestSchema.safeParse({
      query: { sort: 'popularity', yearFrom: '2013', yearTo: '2019' },
    })

    expect(parsed.success).toBe(true)
  })
})
