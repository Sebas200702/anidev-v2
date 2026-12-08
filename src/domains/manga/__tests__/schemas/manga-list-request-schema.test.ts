/**
 * Tests for the manga list request boundary rules.
 *
 * @module domains/manga/__tests__/schemas/manga-list-request-schema
 */
import { describe, expect, it } from 'vitest'
import { mangaListRequestSchema } from '@manga/schemas/manga-schema'

const parse = (query: Record<string, string>) =>
  mangaListRequestSchema.safeParse({ query })

describe('mangaListRequestSchema — score range', () => {
  it('rejects scoreMin greater than scoreMax', () => {
    const result = parse({ scoreMin: '9', scoreMax: '3' })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.path).toEqual(['query', 'scoreMin'])
  })

  it('accepts equal bounds and a single bound', () => {
    expect(parse({ scoreMin: '7', scoreMax: '7' }).success).toBe(true)
    expect(parse({ scoreMin: '7' }).success).toBe(true)
    expect(parse({ scoreMax: '7' }).success).toBe(true)
  })

  it('rejects the removed relevance sort', () => {
    expect(parse({ sort: 'relevance' }).success).toBe(false)
  })
})
