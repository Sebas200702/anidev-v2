import { describe, expect, it } from 'vitest'
import {
  getBarHeight,
  getColumnText,
  getDecadeSummary,
  getNiceMax,
  getShare,
  getShortLabel,
  splitDecadeLabel,
  getTicks,
} from '@people/components/decade-chart/scale'

describe('getNiceMax', () => {
  it.each([
    [0, 0],
    [1, 2],
    [3, 4],
    [9, 10],
    [47, 50],
    [212, 250],
    [399, 400],
  ])('rounds %i up to an even tick ceiling %i', (max, expected) => {
    expect(getNiceMax(max)).toBe(expected)
  })
})

describe('getTicks', () => {
  it('returns 0, half and full of the rounded ceiling', () => {
    expect(getTicks(212)).toEqual([
      { value: 0, percent: 0 },
      { value: 125, percent: 50 },
      { value: 250, percent: 100 },
    ])
  })

  it('returns only the baseline when nothing is counted', () => {
    expect(getTicks(0)).toEqual([{ value: 0, percent: 0 }])
  })
})

describe('getBarHeight', () => {
  it('scales against the ceiling', () => {
    expect(getBarHeight(125, 250)).toBe(50)
  })

  it('keeps a non-zero value visible', () => {
    expect(getBarHeight(1, 250)).toBe(3)
  })

  it('is flat for zero or an empty chart', () => {
    expect(getBarHeight(0, 250)).toBe(0)
    expect(getBarHeight(5, 0)).toBe(0)
  })
})

describe('getShare', () => {
  it('rounds to a whole percent of the total', () => {
    expect(getShare(212, 399)).toBe(53)
  })

  it('is 0 without a total', () => {
    expect(getShare(0, 0)).toBe(0)
  })
})

describe('getShortLabel', () => {
  it('shortens a decade', () => {
    expect(getShortLabel('1980s')).toBe("'80s")
    expect(getShortLabel('2020s')).toBe("'20s")
  })

  it('leaves other labels alone', () => {
    expect(getShortLabel('Unknown')).toBe('Unknown')
  })
})

describe('getDecadeSummary', () => {
  it('names the peak and the total', () => {
    const bars = [
      { label: '2010s', value: 100 },
      { label: '2020s', value: 212 },
    ]
    expect(getDecadeSummary(bars, 'anime')).toBe(
      'Anime by decade: 312 in total, peak 212 in the 2020s'
    )
  })

  it('says so when there is nothing', () => {
    expect(getDecadeSummary([{ label: '2010s', value: 0 }], 'anime')).toBe(
      'Anime by decade: none'
    )
  })
})

describe('splitDecadeLabel', () => {
  it('separates the year from the s', () => {
    expect(splitDecadeLabel('2010s')).toEqual({ year: '2010', suffix: 's' })
    expect(splitDecadeLabel("'80s")).toEqual({ year: "'80", suffix: 's' })
  })

  it('leaves other labels whole', () => {
    expect(splitDecadeLabel('Directors')).toEqual({
      year: 'Directors',
      suffix: '',
    })
  })
})

describe('getColumnText', () => {
  const base = { unit: 'anime', total: 400, isPeak: false, hasLink: true }

  it('names what a link shows', () => {
    expect(getColumnText({ label: '2010s', value: 211 }, base)).toBe(
      'Show 211 anime from the 2010s, 53% of the total'
    )
  })

  it('is a plain reading without a link or without anime', () => {
    expect(
      getColumnText({ label: '2010s', value: 211 }, { ...base, hasLink: false })
    ).toBe('2010s: 211 anime, 53% of the total')
    expect(getColumnText({ label: '1980s', value: 0 }, base)).toBe(
      '1980s: 0 anime, 0% of the total'
    )
  })

  it('flags the peak', () => {
    expect(
      getColumnText({ label: '2010s', value: 211 }, { ...base, isPeak: true })
    ).toBe('Show 211 anime from the 2010s, 53% of the total, peak')
  })
})
