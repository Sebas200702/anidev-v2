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
  it('drops adult anime and the 0 popularity sentinel', () => {
    const { sql, params } = db
      .select()
      .from(anime)
      .where(buildCarouselFilters())
      .toSQL()

    expect(sql).toContain('NOT "anime"."is_adult"')
    expect(sql).toContain('"popularity_rank" >')
    expect(params).toContain(0)
  })

  it('requires the banner and clear logo by default, or the given media', () => {
    const where = (media?: readonly string[]) =>
      db.select().from(anime).where(buildCarouselFilters({}, media)).toSQL()
        .params

    expect(where()).toEqual(expect.arrayContaining(['banner', 'clearlogo']))
    expect(where(['clearart'])).toContain('clearart')
    expect(where(['clearart'])).not.toContain('banner')
  })

  it('checks each media type with a correlated EXISTS, not a GROUP BY', () => {
    const { sql } = db
      .select({ malId: anime.malId })
      .from(anime)
      .where(buildCarouselFilters())
      .toSQL()

    const exists = sql.match(/exists\s+\(\s*select 1 from "anime_media"/gi)
    expect(exists).toHaveLength(2)
    expect(sql).not.toMatch(/group by|having/i)
  })
})

describe('buildCarouselFilters with criteria', () => {
  /** Compiles the filters and keeps only the WHERE clause. */
  const toSql = (criteria: Parameters<typeof buildCarouselFilters>[0]) => {
    const { sql, params } = db
      .select({ malId: anime.malId })
      .from(anime)
      .where(buildCarouselFilters(criteria))
      .toSQL()
    return { sql: sql.slice(sql.indexOf(' where ')), params }
  }

  it('adds no genre or year condition without criteria', () => {
    const { sql } = toSql({})

    expect(sql).not.toContain('"anime_genre"')
    expect(sql).not.toContain('"year"')
  })

  it('narrows to the genre through anime_genre', () => {
    const { sql, params } = toSql({ genreId: 22 })

    expect(sql).toContain('"anime_genre"')
    expect(sql).toContain('"genre_id" =')
    expect(params).toContain(22)
  })

  it('bounds the year on both sides of a closed window', () => {
    const { sql, params } = toSql({ years: { from: 2005, to: 2012 } })

    expect(sql).toContain('"year" >=')
    expect(sql).toContain('"year" <=')
    expect(params).toEqual(expect.arrayContaining([2005, 2012]))
  })

  it('leaves an open window unbounded above', () => {
    const { sql, params } = toSql({ years: { from: 2020 } })

    expect(sql).toContain('"year" >=')
    expect(sql).not.toContain('"year" <=')
    expect(params).toContain(2020)
  })
})

describe('buildCarouselFilters popularity cap', () => {
  it('keeps only anime inside the popularity cap', async () => {
    const { CAROUSEL_POPULARITY_CAP } = await import('@anime/constants')
    const { sql, params } = db
      .select({ malId: anime.malId })
      .from(anime)
      .where(buildCarouselFilters())
      .toSQL()

    expect(sql).toContain('"popularity_rank" <=')
    expect(params).toContain(CAROUSEL_POPULARITY_CAP)
  })
})

describe('buildCarouselFilters adult floor', () => {
  it('applies the floor without a genre lookup', () => {
    const { sql } = db
      .select()
      .from(anime)
      .where(buildCarouselFilters())
      .toSQL()

    expect(sql).not.toContain('anime_genre')
    expect(sql).toContain('NOT "anime"."is_adult"')
  })
})
