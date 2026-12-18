/**
 * SQL-generation unit tests for the anime-list filter builder.
 *
 * @module domains/anime/__tests__/repositories/anime-list-filters
 * @remarks
 * Validates generated SQL offline via Drizzle `.toSQL()` (no DB connection).
 * Index usage and execution are covered by CI integration tests against a real
 * Postgres service container.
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

describe('buildAnimeListFilters — season and score range', () => {
  it('emits equality on season and range bounds on score', () => {
    const conditions = buildAnimeListFilters({
      season: 'spring',
      scoreMin: 7,
      scoreMax: 9,
      parentalVariant: 'full',
    })
    const { sql, params } = db
      .select()
      .from(anime)
      .where(and(...conditions))
      .toSQL()

    expect(sql).toContain('"season"')
    expect(sql).toContain('"score"')
    expect(params).toContain('spring')
    expect(params).toContain(7)
    expect(params).toContain(9)
  })

  it('matches titles and synonyms through an id UNION (one index per branch)', () => {
    const conditions = buildAnimeListFilters({
      query: 'zqxw',
      parentalVariant: 'full',
    })
    const { sql } = db
      .select()
      .from(anime)
      .where(and(...conditions))
      .toSQL()

    expect(sql.toLowerCase()).toMatch(/"anime"\."mal_id" in \(\s*select/)
    expect(sql.toLowerCase()).toContain('union')
    expect(sql.toLowerCase()).not.toContain('exists')
    expect(sql).toContain('anime_title_synonym')
  })

  it('emits an index-backed folded LIKE predicate for free-text query', () => {
    const conditions = buildAnimeListFilters({
      query: 'Narutó',
      parentalVariant: 'full',
    })
    const { sql, params } = db
      .select()
      .from(anime)
      .where(and(...conditions))
      .toSQL()

    expect(sql).toContain('search_fold("anime"."title")')
    expect(sql.toLowerCase()).not.toContain('ilike')
    expect(params).toContain('%naruto%')
  })

  it('omits score bounds when not provided', () => {
    const conditions = buildAnimeListFilters({
      season: 'winter',
      parentalVariant: 'full',
    })
    const { params } = db
      .select()
      .from(anime)
      .where(and(...conditions))
      .toSQL()
    expect(params).toEqual(['winter'])
  })
})

describe('buildAnimeListFilters — parental floor', () => {
  it('safe variant excludes adult anime through the stored flag', () => {
    const conditions = buildAnimeListFilters({ parentalVariant: 'safe' })
    const { sql } = db
      .select()
      .from(anime)
      .where(and(...conditions))
      .toSQL()

    expect(sql).toContain('NOT "anime"."is_adult"')
  })

  it('safe variant reads no genre table for the floor', () => {
    const conditions = buildAnimeListFilters({ parentalVariant: 'safe' })
    const { sql } = db
      .select()
      .from(anime)
      .where(and(...conditions))
      .toSQL()

    expect(sql).toContain('NOT "anime"."is_adult"')
    expect(sql).not.toContain('anime_genre')
  })

  it('full variant emits no genre predicate', () => {
    const conditions = buildAnimeListFilters({ parentalVariant: 'full' })
    const { sql } = db
      .select()
      .from(anime)
      .where(and(...conditions))
      .toSQL()
    expect(sql).not.toContain('anime_genre')
  })

  it('applies the safe floor when the variant is unset (fail-closed)', () => {
    expect(buildAnimeListFilters({})).toHaveLength(1)
  })

  it('full variant does not restrict ratings', () => {
    expect(buildAnimeListFilters({ parentalVariant: 'full' })).toHaveLength(0)
  })
})
