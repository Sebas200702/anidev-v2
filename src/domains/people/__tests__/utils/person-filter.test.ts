import { describe, expect, it } from 'vitest'
import {
  getFilterClearHref,
  getFilterHref,
  getFilterLabel,
  getFilterNoun,
  getFilterQuery,
  parsePersonFilter,
} from '@people/utils/person-filter'

const person = { malId: 65, name: 'Miyano, Mamoru' }
const parse = (tab: string, query: string) =>
  parsePersonFilter(tab, new URLSearchParams(query))

describe('parsePersonFilter', () => {
  it('reads a decade on the roles tab, with or without the s', () => {
    expect(parse('roles', 'decade=2010s')).toEqual({
      kind: 'decade',
      decade: 2010,
    })
    expect(parse('roles', 'decade=2010')).toEqual({
      kind: 'decade',
      decade: 2010,
    })
  })

  it('reads a position on the credits tab', () => {
    expect(parse('credits', 'position=Director')).toEqual({
      kind: 'position',
      position: 'Director',
    })
  })

  it('ignores a filter on the tab that does not list it', () => {
    expect(parse('credits', 'decade=2010s')).toBeUndefined()
    expect(parse('roles', 'position=Director')).toBeUndefined()
  })

  it('ignores every filter on Overview', () => {
    expect(parse('overview', 'decade=2010s&position=Director')).toBeUndefined()
  })

  it.each([
    'decade=',
    'decade=abc',
    'decade=2015s',
    'decade=1890s',
    'decade=2100s',
    'decade=2010sx',
  ])('rejects the decade query %s', (query) => {
    expect(parse('roles', query)).toBeUndefined()
  })

  it('rejects an empty or oversized position', () => {
    expect(parse('credits', 'position=%20')).toBeUndefined()
    expect(parse('credits', `position=${'a'.repeat(81)}`)).toBeUndefined()
  })
})

describe('filter links', () => {
  it('sends a decade to Roles and a position to Credits', () => {
    expect(getFilterHref(person, { kind: 'decade', decade: 2010 })).toBe(
      '/staff/65/mamoru-miyano/roles?decade=2010s'
    )
    expect(
      getFilterHref(person, {
        kind: 'position',
        position: 'Theme Song Performance',
      })
    ).toBe(
      '/staff/65/mamoru-miyano/credits?position=Theme%20Song%20Performance'
    )
  })

  it('clears back to the unfiltered tab', () => {
    expect(getFilterClearHref(person, { kind: 'decade', decade: 2010 })).toBe(
      '/staff/65/mamoru-miyano/roles'
    )
  })

  it('labels and counts each kind', () => {
    const decade = { kind: 'decade', decade: 1990 } as const
    expect(getFilterLabel(decade)).toBe('1990s')
    expect(getFilterNoun(decade)).toBe('anime')
    expect(getFilterQuery(decade)).toBe('decade=1990s')
    expect(getFilterNoun({ kind: 'position', position: 'Director' })).toBe(
      'works'
    )
  })
})
