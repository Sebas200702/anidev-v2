import { describe, expect, it } from 'vitest'
import { getAnimeSeason } from '@layouts/components/header/season'

const utc = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day, 12))

describe('getAnimeSeason', () => {
  it.each([
    [utc(2026, 1, 1), 'Winter'],
    [utc(2026, 3, 31), 'Winter'],
    [utc(2026, 4, 1), 'Spring'],
    [utc(2026, 6, 30), 'Spring'],
    [utc(2026, 7, 1), 'Summer'],
    [utc(2026, 9, 30), 'Summer'],
    [utc(2026, 10, 1), 'Fall'],
    [utc(2026, 12, 31), 'Fall'],
  ])('maps %s to %s by calendar quarter', (date, name) => {
    expect(getAnimeSeason(date).name).toBe(name)
  })

  it('starts the cour at week 1 on the first day of the quarter', () => {
    expect(getAnimeSeason(utc(2026, 10, 1)).week).toBe(1)
    expect(getAnimeSeason(utc(2026, 10, 7)).week).toBe(1)
    expect(getAnimeSeason(utc(2026, 10, 8)).week).toBe(2)
  })

  it('counts whole weeks since the quarter began', () => {
    expect(getAnimeSeason(utc(2026, 12, 10)).week).toBe(11)
  })

  it('caps the week at the 13-week cour length', () => {
    const season = getAnimeSeason(utc(2026, 12, 31))
    expect(season.week).toBe(13)
    expect(season.totalWeeks).toBe(13)
  })

  it('reports the year of the season', () => {
    expect(getAnimeSeason(utc(2027, 2, 14)).year).toBe(2027)
  })
})
