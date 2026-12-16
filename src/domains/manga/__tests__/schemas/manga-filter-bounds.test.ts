import { describe, expect, it } from 'vitest'
import { mangaFiltersParamsSchema } from '@manga/schemas/manga-schema'

const long = 'a'.repeat(101)

describe('mangaFiltersParamsSchema — free-text bounds', () => {
  it.each(['query', 'genre', 'theme', 'demographic', 'status', 'type'])(
    'rejects an over-long %s',
    (field) => {
      expect(
        mangaFiltersParamsSchema.safeParse({ [field]: long }).success
      ).toBe(false)
    }
  )

  it('keeps normal values and trims the query', () => {
    expect(
      mangaFiltersParamsSchema.parse({ query: ' berserk ', genre: 'Action' })
    ).toMatchObject({ query: 'berserk', genre: 'Action' })
  })
})
