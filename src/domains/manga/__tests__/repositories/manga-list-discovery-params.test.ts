/**
 * Unit tests for the additive manga-list params used by home discovery:
 * the `popularity` sort and the `yearFrom` / `yearTo` era range.
 *
 * @module domains/manga/__tests__/repositories/manga-list-discovery-params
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
const { manga } = await import('@db/schemas/manga')
const { buildMangaListSort } = await import(
  '@manga/repositories/manga-list/sort'
)
const { buildMangaListConditions } = await import(
  '@manga/repositories/manga-list/filters'
)
const { mapMangaFilters } = await import('@manga/services/manga-service')
const { mangaListRequestSchema } = await import('@manga/schemas')

const orderSql = (filters: Parameters<typeof buildMangaListSort>[0]) =>
  db
    .select()
    .from(manga)
    .orderBy(...buildMangaListSort(filters))
    .toSQL()
    .sql.toLowerCase()

const whereSql = (
  filters: Parameters<typeof buildMangaListConditions>[0]
): { sql: string; params: unknown[] } => {
  const { sql, params } = db
    .select()
    .from(manga)
    .where(and(...buildMangaListConditions(filters)))
    .toSQL()
  return { sql: sql.slice(sql.indexOf(' where ')), params }
}

describe('manga list — popularity sort', () => {
  it('orders by members, most popular first, unknown last', () => {
    expect(orderSql({ sort: 'popularity' })).toMatch(
      /"members" desc nulls last, "manga"\."mal_id" asc/
    )
  })
})

describe('manga list — year range', () => {
  it('bounds the year on both ends', () => {
    const { sql, params } = whereSql({
      yearFrom: 2000,
      yearTo: 2012,
      parentalVariant: 'full',
    })

    expect(sql).toMatch(/"year" >= \$\d+/)
    expect(sql).toMatch(/"year" <= \$\d+/)
    expect(params).toEqual(expect.arrayContaining([2000, 2012]))
  })

  it('passes the range through the filter mapper', () => {
    const filters = mapMangaFilters({
      page: 1,
      limit: 10,
      yearFrom: 2013,
      yearTo: 2019,
    })

    expect(filters).toMatchObject({ yearFrom: 2013, yearTo: 2019 })
  })

  it('validates the range and the new sort at the request edge', () => {
    const ok = mangaListRequestSchema.safeParse({
      query: { sort: 'popularity', yearFrom: '2013', yearTo: '2019' },
    })
    const reversed = mangaListRequestSchema.safeParse({
      query: { yearFrom: '2020', yearTo: '2010' },
    })

    expect(ok.success).toBe(true)
    expect(reversed.success).toBe(false)
  })
})
