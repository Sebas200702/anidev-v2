/**
 * Unit tests for the per-catalog filter groups of the search page.
 *
 * @module domains/search/__tests__/components/search-filter-groups
 */
import { describe, expect, it } from 'vitest'
import { buildFilterGroups } from '@search/components/search-filters/groups'
import type { SearchUrlState } from '@search/utils/search-url'

const state = (over: Partial<SearchUrlState>): SearchUrlState => ({
  type: 'anime',
  genre: [],
  status: [],
  format: [],
  page: 1,
  ...over,
})

const vocab = { genres: ['Action', 'Drama'], demographics: ['Shounen'] }
const groups = (s: SearchUrlState, labels = {}) =>
  buildFilterGroups(s, vocab, labels)
const names = (s: SearchUrlState) => groups(s).map(({ name }) => name)
const group = (s: SearchUrlState, name: string) =>
  groups(s).find((item) => item.name === name)

describe('buildFilterGroups', () => {
  it('gives every catalog its own filters; the toolbar owns the sort', () => {
    expect(names(state({}))).toEqual([
      'format',
      'status',
      'score',
      'genre',
      'demo',
      'season',
      'from',
    ])
    expect(names(state({ type: 'characters' }))).toEqual(['role', 'lang'])
    expect(names(state({ type: 'staff' }))).toEqual(['kind', 'lang', 'decade'])
    expect(names(state({ type: 'magazines' }))).toEqual(['status', 'min'])
    expect(names(state({ type: 'all' }))).toEqual([])
  })

  it('checks the options in the state', () => {
    const [format] = groups(state({ type: 'artists', format: ['op'] }))
    expect(format.options).toEqual([
      { value: 'op', label: 'Openings', isChecked: true },
      { value: 'ed', label: 'Endings', isChecked: false },
    ])
  })

  it('matches stored names to slugs for resolved facets', () => {
    expect(group(state({ genre: ['drama'] }), 'genre')?.options).toEqual([
      { value: 'Action', label: 'Action', isChecked: false },
      { value: 'Drama', label: 'Drama', isChecked: true },
    ])
  })

  it('draws small single choices as segments and adds the current value', () => {
    const score = group(state({ scoreMin: 7.5 }), 'score')
    expect(score).toMatchObject({
      kind: 'range',
      value: 7.5,
      min: 0,
      max: 10,
      step: 0.5,
    })
    expect(group(state({}), 'score')?.value).toBe(0)
    expect(group(state({ type: 'music' }), 'format')?.kind).toBe('segment')
    expect(
      group(state({ type: 'studios' }), 'min')?.options.map(
        ({ label }) => label
      )
    ).toEqual(['Any', '10+', '50+', '100+'])
    expect(group(state({ type: 'magazines' }), 'status')?.kind).toBe('toggle')
  })

  it('pairs season and year under one label', () => {
    const when = group(state({ season: 'fall', year: 2023 }), 'season')
    expect(when?.kind).toBe('pair')
    expect(when?.children?.map(({ name }) => name)).toEqual(['season', 'year'])
    expect(
      when?.children?.[1].options.find(({ isChecked }) => isChecked)?.value
    ).toBe('2023')
  })

  it('offers From / To year selects for anime, manga and music', () => {
    for (const type of ['anime', 'manga', 'music'] as const) {
      const range = group(state({ type, yearFrom: 2013, yearTo: 2019 }), 'from')
      expect(range?.kind).toBe('pair')
      expect(range?.children?.map(({ name }) => name)).toEqual(['from', 'to'])
      const [from, to] = range?.children ?? []
      expect(from.options.find(({ isChecked }) => isChecked)?.value).toBe(
        '2013'
      )
      expect(to.options.find(({ isChecked }) => isChecked)?.value).toBe('2019')
      expect(range?.clearHref).toBe(`/search/${type}`)
    }
    expect(group(state({ type: 'staff' }), 'from')).toBeUndefined()
    expect(group(state({}), 'from')?.clearHref).toBeUndefined()
  })

  it('links a clear for active groups only', () => {
    const active = groups(state({ format: ['tv'], scoreMin: 8 }))
    expect(active.find(({ name }) => name === 'format')?.clearHref).toBe(
      '/search/anime/score-8'
    )
    expect(
      active.find(({ name }) => name === 'status')?.clearHref
    ).toBeUndefined()
  })

  it('lists the studios applied, named, each with its remove link', () => {
    const studio = buildFilterGroups(state({ producer: [11] }), vocab, {
      producer: ['Madhouse'],
    }).find(({ name }) => name === 'producer')
    expect(studio).toMatchObject({
      kind: 'links',
      label: 'Studio',
      links: [{ label: 'Madhouse', href: '/search/anime' }],
    })
  })
})

describe('buildFilterGroups — option counts', () => {
  it('attaches the catalog-wide count of each option', () => {
    const format = buildFilterGroups(state({}), {
      ...vocab,
      counts: { format: { TV: 8882 }, genre: { Drama: 3222 } },
    }).find(({ name }) => name === 'format')
    expect(format?.options[0]).toEqual({
      value: 'TV',
      label: 'TV',
      isChecked: false,
      count: 8882,
    })
    expect(format?.options[1].count).toBeUndefined()
  })
})
