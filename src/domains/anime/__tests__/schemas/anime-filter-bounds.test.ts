import { describe, expect, it } from 'vitest'
import { animeFiltersParamsSchema } from '@anime/schemas/anime-list-schema'

const long = 'a'.repeat(101)

describe('animeFiltersParamsSchema — free-text bounds', () => {
  it.each(['query', 'season', 'genre', 'demographic', 'status', 'type'])(
    'rejects an over-long %s',
    (field) => {
      expect(
        animeFiltersParamsSchema.safeParse({ [field]: long }).success
      ).toBe(false)
    }
  )

  it('rejects a genre array with more than 10 items or an over-long item', () => {
    const many = Array.from({ length: 11 }, (_, i) => `g${i}`)
    expect(animeFiltersParamsSchema.safeParse({ genre: many }).success).toBe(
      false
    )
    expect(animeFiltersParamsSchema.safeParse({ genre: [long] }).success).toBe(
      false
    )
  })

  it('keeps normal values and trims query and season', () => {
    const parsed = animeFiltersParamsSchema.parse({
      query: '  naruto ',
      season: 'winter',
      genre: ['action', 'comedy'],
    })
    expect(parsed).toMatchObject({
      query: 'naruto',
      season: 'winter',
      genre: ['action', 'comedy'],
    })
    expect(animeFiltersParamsSchema.parse({ genre: 'a,b' }).genre).toBe('a,b')
  })
})
