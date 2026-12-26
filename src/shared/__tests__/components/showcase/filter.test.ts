import { describe, expect, it } from 'vitest'
import { isCardShown, matchesQuery } from '@components/showcase/filter'

describe('matchesQuery', () => {
  it('matches everything on an empty query', () => {
    expect(matchesQuery('Button primary action', '  ')).toBe(true)
  })

  it('is case-insensitive and needs every term', () => {
    expect(matchesQuery('Button primary action', 'PRIMARY button')).toBe(true)
    expect(matchesQuery('Button primary action', 'button chip')).toBe(false)
  })
})

describe('isCardShown', () => {
  it('keeps extra cards hidden until something is searched', () => {
    expect(isCardShown('Chip', '', true)).toBe(false)
    expect(isCardShown('Chip', 'chip', true)).toBe(true)
    expect(isCardShown('Chip', 'button', true)).toBe(false)
  })

  it('shows drawn cards on an empty search', () => {
    expect(isCardShown('Chip', '', false)).toBe(true)
  })
})
