import { describe, expect, it, vi } from 'vitest'
import type { MangaFilters } from '@manga/types'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { and } = await import('drizzle-orm')
const { db } = await import('@db/client')
const { manga } = await import('@db/schemas/manga')
const { buildMangaListConditions } = await import(
  '@manga/repositories/manga-list/filters'
)

describe('buildMangaListConditions', () => {
  it('emits type filter', () => {
    const conditions = buildMangaListConditions({
      type: ['manga'],
      parentalVariant: 'full',
    } as MangaFilters)
    const { sql, params } = db
      .select()
      .from(manga)
      .where(and(...conditions))
      .toSQL()
    expect(sql).toContain('"type"')
    expect(params).toContain('manga')
  })

  it('emits score range', () => {
    const conditions = buildMangaListConditions({
      scoreMin: 7,
      scoreMax: 9,
      parentalVariant: 'full',
    } as MangaFilters)
    const { sql, params } = db
      .select()
      .from(manga)
      .where(and(...conditions))
      .toSQL()
    expect(sql).toContain('"score"')
    expect(params).toContain(7)
    expect(params).toContain(9)
  })

  it('emits a folded free-text LIKE on titles and synonym subquery', () => {
    const conditions = buildMangaListConditions({
      query: 'ZQXW',
      parentalVariant: 'full',
    } as MangaFilters)
    const { sql, params } = db
      .select()
      .from(manga)
      .where(and(...conditions))
      .toSQL()
    expect(sql).toContain('search_fold("manga"."title")')
    expect(sql).toContain('search_fold("manga_title_synonym"."title")')
    expect(params).toContain('%zqxw%')
    // One id UNION, so each branch keeps its own trigram index.
    expect(sql.toLowerCase()).toMatch(/"manga"\."mal_id" in \(\s*select/)
    expect(sql.toLowerCase()).toContain('union')
  })

  it('never lets LIKE wildcards of the term act as wildcards', () => {
    const conditions = buildMangaListConditions({
      query: '100%_a\\b',
      parentalVariant: 'full',
    } as MangaFilters)
    const { params } = db
      .select()
      .from(manga)
      .where(and(...conditions))
      .toSQL()
    // `%`, `_` and `\\` are separators: folding turns them into spaces.
    expect(params).toContain('%100 a b%')
    expect(params).not.toContain('%100%_a\\b%')
  })

  it('matches accented titles from a plain query and vice versa', () => {
    const paramsOf = (query: string) =>
      db
        .select()
        .from(manga)
        .where(
          and(
            ...buildMangaListConditions({
              query,
              parentalVariant: 'full',
            } as MangaFilters)
          )
        )
        .toSQL().params
    expect(paramsOf('Pokémon')).toContain('%pokemon%')
    expect(paramsOf('pokemon')).toContain('%pokemon%')
  })

  it('safe parental variant excludes adult genres', () => {
    const conditions = buildMangaListConditions({
      parentalVariant: 'safe',
    } as MangaFilters)
    const { sql } = db
      .select()
      .from(manga)
      .where(and(...conditions))
      .toSQL()
    // Stored flag (database triggers keep it equal to "has an adult genre").
    expect(sql).toContain('"manga"."is_adult" = $')
    expect(sql).not.toContain('manga_genre')
  })

  it('filters by genre, theme, demographic, status and year', () => {
    const conditions = buildMangaListConditions({
      genre: ['Action'],
      theme: ['Ninja'],
      demographic: ['Shonen'],
      status: ['Finished'],
      year: 2002,
      parentalVariant: 'full',
    } as MangaFilters)
    const { sql, params } = db
      .select()
      .from(manga)
      .where(and(...conditions))
      .toSQL()
    expect(sql).toContain('manga_genre')
    expect(sql).toContain('manga_theme')
    expect(sql).toContain('manga_demographic')
    expect(params).toContain('Finished')
    expect(params).toContain(2002)
  })

  it('reads reader groups from demographic links or genres, by name', () => {
    const { sql, params } = db
      .select()
      .from(manga)
      .where(
        and(
          ...buildMangaListConditions({
            demographic: ['Josei'],
            parentalVariant: 'full',
          } as MangaFilters)
        )
      )
      .toSQL()
    // Correlated per work, so only the listed rows are probed.
    expect(sql).toMatch(
      /\(EXISTS \([^)]*FROM manga_demographic[\s\S]*md\.manga_id = "manga"\."mal_id"/
    )
    expect(sql).toMatch(
      /OR EXISTS \([\s\S]*FROM manga_genre[\s\S]*mg\.manga_id = "manga"\."mal_id"/
    )
    expect(sql).not.toContain('UNION')
    expect(sql).toContain('g.name IN (SELECT name FROM demographic)')
    // Once per branch, so each keeps its own index.
    expect(params.filter((p) => p === 'Josei')).toHaveLength(2)
  })

  it('keeps the reader group alternatives inside their own parentheses', () => {
    const [condition] = buildMangaListConditions({
      demographic: ['Josei'],
      parentalVariant: 'full',
    } as MangaFilters)
    const { sql } = db.select().from(manga).where(condition).toSQL()
    expect(sql).toMatch(/where \(EXISTS [\s\S]*\)\)$/)
  })

  it('full variant does not add parental floor', () => {
    const safe = buildMangaListConditions({
      parentalVariant: 'safe',
    } as MangaFilters)
    const full = buildMangaListConditions({
      parentalVariant: 'full',
    } as MangaFilters)
    expect(full.length).toBeLessThan(safe.length)
  })

  it('unset variant is fail-closed (safe)', () => {
    const unset = buildMangaListConditions({} as MangaFilters)
    const safe = buildMangaListConditions({
      parentalVariant: 'safe',
    } as MangaFilters)
    expect(unset).toHaveLength(safe.length)
  })
})

describe('buildMangaListConditions — producer scope', () => {
  it('restricts to works linked to the producer', () => {
    const conditions = buildMangaListConditions({
      producerId: 1234,
      parentalVariant: 'full',
    } as MangaFilters)
    const { sql, params } = db
      .select()
      .from(manga)
      .where(and(...conditions))
      .toSQL()
    expect(sql).toContain('"manga_producer"')
    expect(params).toContain(1234)
  })
})
