import { describe, expect, it } from 'vitest'
import { matchesQuery } from '@components/showcase/filter'

describe('matchesQuery', () => {
  it('matches everything on an empty query', () => {
    expect(matchesQuery('Button primary action', '  ')).toBe(true)
  })

  it('is case-insensitive and needs every term', () => {
    expect(matchesQuery('Button primary action', 'PRIMARY button')).toBe(true)
    expect(matchesQuery('Button primary action', 'button chip')).toBe(false)
  })
})
