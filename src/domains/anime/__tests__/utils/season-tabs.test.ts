import { describe, expect, it } from 'vitest'
import { getSeasonTabs } from '@anime/utils/season-tabs'

const fall = { name: 'Fall', year: 2026 }

describe('getSeasonTabs', () => {
  it('offers the previous, current and next season across years', () => {
    const { tabs, selected } = getSeasonTabs(fall, null)

    expect(tabs.map((tab) => tab.label)).toEqual([
      'Summer 2026',
      'Fall 2026',
      'Winter 2027',
    ])
    expect(tabs.map((tab) => tab.href)).toEqual([
      '/anime?season=summer-2026#this-season',
      '/anime#this-season',
      '/anime?season=winter-2027#this-season',
    ])
    expect(selected).toEqual({ season: 'fall', year: 2026 })
    expect(tabs[1].isSelected).toBe(true)
  })

  it('selects an offered season only', () => {
    expect(getSeasonTabs(fall, 'winter-2027').selected).toEqual({
      season: 'winter',
      year: 2027,
    })
    expect(getSeasonTabs(fall, 'spring-1999').selected).toEqual({
      season: 'fall',
      year: 2026,
    })
  })

  it('goes back a year before winter', () => {
    const { tabs } = getSeasonTabs({ name: 'Winter', year: 2027 }, null)
    expect(tabs[0].label).toBe('Fall 2026')
  })
})
