/**
 * Unit tests for the `demographic` anime list filter.
 *
 * @module domains/anime/__tests__/repositories/anime-list-demographic-filter
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { and } = await import('drizzle-orm')
const { db } = await import('@db/client')
const { anime } = await import('@db/schemas/anime')
const { buildAnimeListFilters } = await import(
  '@anime/repositories/anime-list/filters'
)
const { mapAnimeFilters } = await import('@anime/mappers/anime-filters')
const { animeFiltersParamsSchema } = await import(
  '@anime/schemas/anime-list-schema'
)

const toSql = (filters: Parameters<typeof buildAnimeListFilters>[0]) =>
  db
    .select()
    .from(anime)
    .where(and(...buildAnimeListFilters(filters)))
    .toSQL()

describe('anime list demographic filter', () => {
  it('keeps anime tagged with any of the demographics', () => {
    const { sql, params } = toSql({
      demographic: ['Shounen', 'Seinen'],
      parentalVariant: 'full',
    })
    expect(sql).toContain('"anime_demographic"')
    expect(params).toEqual(expect.arrayContaining(['Shounen', 'Seinen']))
  })

  it('emits nothing without demographics', () => {
    const { sql } = toSql({ demographic: [], parentalVariant: 'full' })
    expect(sql).not.toContain('"anime_demographic"')
  })

  it('maps the comma-separated query parameter', () => {
    const filters = mapAnimeFilters(
      animeFiltersParamsSchema.parse({ demographic: 'Shounen,Seinen' })
    )
    expect(filters.demographic).toEqual(['Shounen', 'Seinen'])
  })
})
