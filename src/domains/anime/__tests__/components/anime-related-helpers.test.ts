import { describe, expect, it } from 'vitest'
import { getRelatedGridColumns } from '@anime/components/anime-related/helpers'

describe('getRelatedGridColumns', () => {
  it('splits the row into 4 equal columns for up to 4 titles', () => {
    for (const count of [1, 2, 3, 4]) {
      expect(getRelatedGridColumns(count, false)).toBe('sm:grid-cols-4')
      expect(getRelatedGridColumns(count, true)).toBe('sm:grid-cols-4')
    }
  })

  it('auto-fills columns past 4 titles', () => {
    expect(getRelatedGridColumns(5, false)).toBe(
      'sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]'
    )
    expect(getRelatedGridColumns(12, true)).toBe(
      'sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]'
    )
  })
})
