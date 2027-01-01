import {
  exploreHref,
  exploreYears,
  parseExplore,
  yearRange,
} from '@tv/utils/explore-query'
import { describe, expect, it } from 'vitest'

const parse = (query: string) => parseExplore(new URLSearchParams(query))

describe('explore query', () => {
  it('reads the filters and drops what is not one', () => {
    expect(parse('catalog=manga&genre=Drama&format=novel&year=1990s')).toEqual({
      catalog: 'manga',
      genre: 'Drama',
      format: 'novel',
      year: '1990s',
    })
    expect(parse('catalog=x&year=1995s')).toEqual({ catalog: 'anime' })
    expect(parse('year=abcd')).toEqual({ catalog: 'anime' })
  })

  it('writes an address that reads back the same', () => {
    const query = parse('catalog=anime&genre=Slice of Life&year=2024')
    const href = exploreHref(query, { format: 'TV' })
    expect(parse(href.split('?')[1] ?? '')).toEqual({ ...query, format: 'TV' })
    expect(exploreHref(query, { genre: undefined })).toBe(
      '/tv/explore?catalog=anime&year=2024'
    )
  })

  it('offers the last years and then the decades, without a gap', () => {
    const years = exploreYears(Date.UTC(2027, 0, 1))
    expect(years.slice(0, 2)).toEqual(['2027', '2026'])
    expect(years.slice(-5)).toEqual([
      '2020',
      '2010s',
      '2000s',
      '1990s',
      '1980s',
    ])
    // 2021 is no longer one of the single years: its decade covers it.
    expect(exploreYears(Date.UTC(2029, 0, 1))).toContain('2020s')
  })

  it('turns a year or a decade into a range', () => {
    expect(yearRange('2024')).toEqual({ yearFrom: 2024, yearTo: 2024 })
    expect(yearRange('1990s')).toEqual({ yearFrom: 1990, yearTo: 1999 })
    expect(yearRange(undefined)).toEqual({})
  })
})
