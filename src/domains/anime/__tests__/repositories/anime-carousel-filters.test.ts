/**
 * SQL-generation tests for the carousel eligibility filters.
 *
 * @module domains/anime/__tests__/repositories/anime-carousel-filters
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { db } = await import('@db/client')
const { anime } = await import('@db/schemas/anime')
const { buildCarouselFilters } = await import(
  '@anime/repositories/anime-carousel'
)

describe('buildCarouselFilters', () => {
  it('drops adult ratings and the 0 popularity sentinel', () => {
    const { sql, params } = db
      .select()
      .from(anime)
      .where(buildCarouselFilters())
      .toSQL()

    expect(sql).toContain('"rating" IS NULL')
    expect(params).toContain('Rx - Hentai')
    expect(sql).toContain('"popularity_rank" >')
    expect(params).toContain(0)
  })

  it('also applies the adult-genre floor', () => {
    const { sql, params } = db
      .select()
      .from(anime)
      .where(buildCarouselFilters())
      .toSQL()

    expect(sql).toContain('anime_genre')
    expect(params).toEqual(expect.arrayContaining(['Hentai', 'Erotica']))
  })
})
