/**
 * Unit tests for the extended anime list/search request schema.
 *
 * @module domains/anime/__tests__/schemas/anime-list-schema
 * @remarks
 * Covers the advanced-search additions (season, score range, sort/order) and the
 * boundary refinements (score range order, relevance-requires-query), while
 * asserting backward compatibility of the pre-existing params.
 */
import { describe, expect, it } from 'vitest'
import {
  animeFiltersParamsSchema,
  animeListRequestSchema,
} from '@anime/schemas/anime-list-schema'

const query = (q: Record<string, unknown>) =>
  animeListRequestSchema.safeParse({ query: q })

describe('animeFiltersParamsSchema — new fields', () => {
  it('accepts season, score range and sort/order, coercing numeric strings', () => {
    const parsed = animeFiltersParamsSchema.parse({
      season: 'spring',
      scoreMin: '7',
      scoreMax: '9',
      sort: 'score',
      order: 'desc',
    })
    expect(parsed.season).toBe('spring')
    expect(parsed.scoreMin).toBe(7)
    expect(parsed.scoreMax).toBe(9)
    expect(parsed.sort).toBe('score')
    expect(parsed.order).toBe('desc')
  })

  it('keeps existing defaults (page/limit) and leaves new fields optional', () => {
    const parsed = animeFiltersParamsSchema.parse({})
    expect(parsed.page).toBe(1)
    expect(parsed.limit).toBe(10)
    expect(parsed.season).toBeUndefined()
    expect(parsed.sort).toBeUndefined()
  })

  it('rejects a score outside 0–10 and unknown sort/order values', () => {
    expect(animeFiltersParamsSchema.safeParse({ scoreMin: '11' }).success).toBe(
      false
    )
    expect(
      animeFiltersParamsSchema.safeParse({ sort: 'popularity' }).success
    ).toBe(false)
    expect(animeFiltersParamsSchema.safeParse({ order: 'up' }).success).toBe(
      false
    )
  })
})

describe('animeListRequestSchema — boundary refinements', () => {
  it('rejects scoreMin greater than scoreMax', () => {
    expect(query({ scoreMin: '8', scoreMax: '5' }).success).toBe(false)
  })

  it('accepts an equal score range', () => {
    expect(query({ scoreMin: '5', scoreMax: '5' }).success).toBe(true)
  })

  it('rejects relevance sort without a usable query', () => {
    expect(query({ sort: 'relevance' }).success).toBe(false)
    expect(query({ sort: 'relevance', query: '   ' }).success).toBe(false)
  })

  it('accepts relevance sort with a non-empty query', () => {
    expect(query({ sort: 'relevance', query: 'cowboy' }).success).toBe(true)
  })

  it('stays backward compatible with only pre-existing params', () => {
    const res = query({ genre: 'Action', year: '2024', query: 'naruto' })
    expect(res.success).toBe(true)
  })
})

describe('animeListRequestSchema — page bound', () => {
  it('rejects page over 10000', () => {
    expect(query({ page: '10001' }).success).toBe(false)
    expect(query({ page: '999999' }).success).toBe(false)
  })

  it('accepts page at the boundary', () => {
    expect(query({ page: '10000' }).success).toBe(true)
  })
})

describe('animeListRequestSchema — upcoming years', () => {
  const nextYear = new Date().getFullYear() + 1

  it('accepts announced future seasons', () => {
    expect(query({ year: String(nextYear) }).success).toBe(true)
    expect(query({ year: String(nextYear + 3) }).success).toBe(true)
  })

  it('rejects years beyond the upcoming window', () => {
    expect(query({ year: String(new Date().getFullYear() + 6) }).success).toBe(
      false
    )
  })
})

describe('animeListRequestSchema — query coercion (#149)', () => {
  const parse = (query: Record<string, unknown>) =>
    animeListRequestSchema.safeParse({ query })

  it('treats blank numeric params as missing, not 0', () => {
    const result = parse({ scoreMin: '', scoreMax: ' ', year: '', page: '' })
    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.data.query.scoreMin).toBeUndefined()
    expect(result.data.query.scoreMax).toBeUndefined()
    expect(result.data.query.year).toBeUndefined()
    expect(result.data.query.page).toBe(1)
  })

  it('accepts repeated facet keys as arrays', () => {
    const result = parse({ genre: ['Action', 'Comedy'] })
    expect(result.success && result.data.query.genre).toEqual([
      'Action',
      'Comedy',
    ])
  })

  it('rejects producer ids above int32', () => {
    expect(parse({ producer: '9999999999' }).success).toBe(false)
    expect(parse({ producer: '14,2147483647' }).success).toBe(true)
    expect(parse({ producer: '14,2147483648' }).success).toBe(false)
  })
})
