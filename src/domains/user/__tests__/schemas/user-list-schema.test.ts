import { describe, expect, it } from 'vitest'
import { getUserListRequestSchema } from '@user/schemas/user-list-schema'

const parse = (query: Record<string, unknown>) =>
  getUserListRequestSchema.safeParse({ query })

describe('getUserListRequestSchema — isFavorite (#149)', () => {
  it.each([
    ['true', true],
    ['1', true],
    ['false', false],
    ['0', false],
  ])('parses %s', (input, expected) => {
    const result = parse({ isFavorite: input })
    expect(result.success && result.data.query.isFavorite).toBe(expected)
  })

  it('leaves it undefined when blank or absent and rejects junk', () => {
    const blank = parse({ isFavorite: '' })
    expect(blank.success && blank.data.query.isFavorite).toBeUndefined()
    expect(parse({ isFavorite: 'maybe' }).success).toBe(false)
  })
})
