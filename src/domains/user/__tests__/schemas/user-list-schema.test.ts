import { describe, expect, it } from 'vitest'
import {
  getUserListRequestSchema,
  userListEntrySchema,
  userListMutationResponseSchema,
} from '@user/schemas/user-list-schema'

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

describe('userListEntrySchema — episodesWatched', () => {
  it.each([[0], [24], [null]])('accepts %s', (episodesWatched) => {
    const result = userListEntrySchema.safeParse({
      animeId: 1,
      episodesWatched,
    })
    expect(result.success).toBe(true)
  })

  it.each([[-1], [1.5], ['3']])('rejects %s', (episodesWatched) => {
    const result = userListEntrySchema.safeParse({
      animeId: 1,
      episodesWatched,
    })
    expect(result.success).toBe(false)
  })

  it('leaves it undefined when omitted so updates keep the stored value', () => {
    const result = userListEntrySchema.safeParse({ animeId: 1 })
    expect(result.success && result.data.episodesWatched).toBeUndefined()
  })

  it('is part of the mutation response entry', () => {
    const entry = {
      animeId: 1,
      status: 'watching',
      isFavorite: false,
      score: null,
      episodesWatched: 3,
      addedAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    }
    const parsed = userListMutationResponseSchema.parse({
      data: entry,
      status: 200,
    })
    expect(parsed.data?.episodesWatched).toBe(3)
  })
})
