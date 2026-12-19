/**
 * Unit tests for the additive manga-list params used by home discovery:
 * the `popularity` sort and the `yearFrom` / `yearTo` era range.
 *
 * @module domains/manga/__tests__/repositories/manga-list-discovery-params
 * @remarks
 * Validates generated SQL offline via Drizzle `.toSQL()` (no DB connection).
 */
import { describe, it, vi } from 'vitest'
import { discoveryParamCases } from '@/test-utils/list-discovery-suite'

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

describe('manga list discovery params', () => {
  it.each(
    discoveryParamCases({
      label: 'manga',
      orderSql,
      whereSql,
      mapFilters: mapMangaFilters,
      requestSchema: mangaListRequestSchema,
      popularityOrder: /"members" desc nulls last, "manga"\."mal_id" asc/,
      sqlRange: [2000, 2012],
      mapperRange: [2013, 2019],
    })
  )('%s', (_title, run) => run())
})
