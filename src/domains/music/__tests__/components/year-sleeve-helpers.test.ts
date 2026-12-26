/** @module domains/music/__tests__/components/year-sleeve-helpers */
import { describe, expect, it } from 'vitest'
import { describeSleeve } from '@music/components/music-landing/helpers'
import { musicLandingFixture } from '@music/fixtures/music-landing'

const lead = musicLandingFixture.openings[0] ?? null

describe('describeSleeve', () => {
  it('names the year, count, opening and anime', () => {
    expect(describeSleeve({ year: 2009, total: 610, lead })).toEqual({
      label:
        '2009, 610 themes, best-known opening: again, Fullmetal Alchemist: Brotherhood',
      count: '610 themes',
      title: 'again',
      artists: 'YUI',
      anime: 'Fullmetal Alchemist: Brotherhood',
    })
  })

  it('drops the anime when the opening has none', () => {
    const view = describeSleeve({
      year: 2009,
      total: 1200,
      lead: lead && { ...lead, anime: null },
    })
    expect(view.label).toBe('2009, 1,200 themes, best-known opening: again')
    expect(view.anime).toBeUndefined()
  })

  it('keeps year and count without an opening', () => {
    expect(describeSleeve({ year: 2009, total: 610, lead: null })).toEqual({
      label: '2009, 610 themes',
      count: '610 themes',
    })
  })

  it('says 1 theme in the singular', () => {
    expect(describeSleeve({ year: 2009, total: 1, lead: null }).count).toBe(
      '1 theme'
    )
  })
})
