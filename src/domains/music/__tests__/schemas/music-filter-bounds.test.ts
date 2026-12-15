import { describe, expect, it } from 'vitest'
import { musicListFiltersParamsSchema } from '@music/schemas/music-list-schema'

describe('musicListFiltersParamsSchema — query bound', () => {
  it('rejects an over-long query', () => {
    expect(
      musicListFiltersParamsSchema.safeParse({ query: 'a'.repeat(101) }).success
    ).toBe(false)
  })

  it('keeps a normal query and trims it', () => {
    expect(
      musicListFiltersParamsSchema.parse({ query: ' gurenge ' }).query
    ).toBe('gurenge')
  })
})
