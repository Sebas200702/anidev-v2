import { describe, expect, it } from 'vitest'
import {
  buildCharacterHref,
  buildPersonHref,
  getPeopleSlug,
} from '@people/utils/people-href'

describe('people hrefs', () => {
  it('slugs a MAL name in reading order', () => {
    expect(getPeopleSlug('Watanabe, Shinichirou', 'person')).toBe(
      'shinichirou-watanabe'
    )
    expect(getPeopleSlug('Guts', 'character')).toBe('guts')
  })

  it('falls back when a name has no letters or digits', () => {
    expect(getPeopleSlug('???', 'character')).toBe('character')
    expect(getPeopleSlug('', 'person')).toBe('person')
  })

  it('builds the bare URL for overview and the tab URL otherwise', () => {
    const guts = { malId: 422, name: 'Guts' }
    expect(buildCharacterHref(guts)).toBe('/character/422/guts')
    expect(buildCharacterHref(guts, 'overview')).toBe('/character/422/guts')
    expect(buildCharacterHref(guts, 'voices')).toBe(
      '/character/422/guts/voices'
    )
    expect(
      buildPersonHref({ malId: 65, name: 'Miyano, Mamoru' }, 'roles')
    ).toBe('/staff/65/mamoru-miyano/roles')
  })

  it('percent-encodes unicode slugs', () => {
    expect(buildCharacterHref({ malId: 1, name: '五条悟' })).toBe(
      `/character/1/${encodeURIComponent('五条悟')}`
    )
  })
})
