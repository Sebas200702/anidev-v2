import { describe, expect, it } from 'vitest'
import { getDetailCardGrid } from '@anime/utils/anime-detail-tab'

describe('getDetailCardGrid', () => {
  it('lays the poster summary out as 2, 3 or 6 equal columns', () => {
    expect(getDetailCardGrid('poster', false)).toBe(
      'grid-cols-2 @lg:grid-cols-3 @4xl:grid-cols-6'
    )
  })

  it('auto-fills the full poster tab with columns of at least 9.5rem', () => {
    expect(getDetailCardGrid('poster', true)).toBe(
      'grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]'
    )
  })

  it('keeps the cast summary to full rows: 6 cards under 4 columns, 8 at 4', () => {
    expect(getDetailCardGrid('cast', false)).toBe(
      'grid-cols-2 @lg:grid-cols-3 @4xl:grid-cols-4 @max-4xl:[&>li:nth-child(n+7)]:hidden'
    )
  })

  it('auto-fills the full cast tab with columns of at least 11rem', () => {
    expect(getDetailCardGrid('cast', true)).toBe(
      'grid-cols-2 @md:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]'
    )
  })
})
