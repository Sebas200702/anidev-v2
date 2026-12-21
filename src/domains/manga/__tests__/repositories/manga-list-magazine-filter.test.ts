/**
 * Tests for the serialization-magazine filter of the manga list.
 *
 * @module domains/manga/__tests__/repositories/manga-list-magazine-filter
 */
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

const toSql = (filters: Record<string, unknown>) => {
  const conditions = buildMangaListConditions(filters as MangaFilters)
  return db
    .select()
    .from(manga)
    .where(and(...conditions))
    .toSQL()
}

describe('buildMangaListConditions — magazine', () => {
  it('keeps works serialized in ANY of the magazines', () => {
    const { sql, params } = toSql({
      magazine: [83, 1234],
      parentalVariant: 'full',
    })
    const lower = sql.toLowerCase()
    expect(lower).toMatch(
      /"mal_id" in \(select "manga_id" from "manga_producer"/
    )
    expect(lower).toContain('"manga_producer"."producer_id" in')
    expect(lower).toContain('"manga_producer"."role" =')
    expect(params).toEqual(expect.arrayContaining([83, 1234, 'serialization']))
  })

  it('emits nothing for an empty or absent list', () => {
    expect(toSql({ magazine: [], parentalVariant: 'full' }).sql).not.toContain(
      'manga_producer'
    )
    expect(toSql({ parentalVariant: 'full' }).sql).not.toContain(
      'manga_producer'
    )
  })

  it('combines with the other filters and keeps the parental floor', () => {
    const { sql, params } = toSql({
      magazine: [83],
      type: ['manga'],
      genre: ['Action'],
      year: 2002,
    })
    const lower = sql.toLowerCase()
    expect(lower).toContain('"manga"."is_adult" = $')
    expect(lower).toContain('"manga_producer"')
    expect(lower).toContain('"manga_genre"')
    expect(params).toEqual(
      expect.arrayContaining([false, 83, 'manga', 'Action', 2002])
    )
  })
})
