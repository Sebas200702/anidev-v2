/**
 * Unit tests for the `genre` anime list filter.
 *
 * @module domains/anime/__tests__/repositories/anime-list-genre-filter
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

const toSql = (filters: Parameters<typeof buildAnimeListFilters>[0]) =>
  db
    .select()
    .from(anime)
    .where(and(...buildAnimeListFilters(filters)))
    .toSQL()

describe('anime list genre filter', () => {
  it('keeps anime tagged with any of the genre ids through EXISTS', () => {
    const { sql, params } = toSql({
      genreIds: [1, 10],
      parentalVariant: 'full',
    })
    expect(sql).toMatch(
      /exists\s+\(\s*select 1 from "anime_genre"\s+where "anime_genre"\."anime_id" = "anime"\."mal_id"\s+and "anime_genre"\."genre_id" in/i
    )
    expect(sql).not.toMatch(/join/i)
    expect(params).toEqual(expect.arrayContaining([1, 10]))
  })

  it('matches nothing when no genre name resolved to an id', () => {
    const { sql } = toSql({ genreIds: [], parentalVariant: 'full' })
    expect(sql).toMatch(/where false/i)
  })

  it('emits nothing without a genre filter', () => {
    const { sql } = toSql({ parentalVariant: 'full' })
    expect(sql).not.toContain('anime_genre')
    expect(sql).not.toMatch(/where false/i)
  })
})
