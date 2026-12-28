import { describe, expect, it } from 'vitest'
import { filterOverviewRelated } from '@anime/components/anime-details/overview-related'
import { animeRelatedFixture } from '@anime/fixtures'
import type { AnimeTimeline } from '@anime/types'

const entry = (malId: number) => ({ malId }) as never

const timeline = (main: number[], branches: number[]): AnimeTimeline =>
  ({
    main: main.map(entry),
    branches: branches.map(entry),
  }) as unknown as AnimeTimeline

describe('filterOverviewRelated', () => {
  it('returns the list unchanged without a timeline', () => {
    const out = filterOverviewRelated(animeRelatedFixture, undefined)
    expect(out).toEqual(animeRelatedFixture)
  })

  it('drops titles shown on the timeline main path and branches', () => {
    const out = filterOverviewRelated(
      animeRelatedFixture,
      timeline([5], [4037])
    )
    expect(out.map(({ anime }) => anime.malId)).toEqual([17205])
  })

  it('returns nothing when every title is on the timeline', () => {
    const out = filterOverviewRelated(
      animeRelatedFixture,
      timeline([5, 17205], [4037])
    )
    expect(out).toEqual([])
  })
})
