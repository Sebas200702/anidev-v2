/**
 * Unit tests for the additive anime-list params used by home discovery:
 * the `popularity` sort and the `yearFrom` / `yearTo` era range.
 *
 * @module domains/anime/__tests__/repositories/anime-list-discovery-params
 * @remarks
 * Validates generated SQL offline via Drizzle `.toSQL()` (no DB connection).
 */
import { describe, it, vi } from 'vitest'
import { discoveryParamCases } from '@/test-utils/list-discovery-suite'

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

describe('anime list discovery params', () => {
  it.each(
    discoveryParamCases({
      label: 'anime',
      orderSql,
      whereSql,
      mapFilters: mapAnimeFilters,
      requestSchema: animeListRequestSchema,
      popularityOrder: /"members" desc nulls last, "anime"\."mal_id" asc/,
      sqlRange: [2013, 2019],
      mapperRange: [2000, 2012],
    })
  )('%s', (_title, run) => run())
})
