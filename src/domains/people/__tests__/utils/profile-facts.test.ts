import { describe, expect, it } from 'vitest'
import {
  formatAge,
  formatCountry,
  isKnownValue,
} from '@people/utils/profile-facts'

describe('profile facts', () => {
  it.each([
    ['17', '17'],
    ['17-', '17+'],
    ['19- (Past)', '19+ (Past)'],
    ['23-25', '23-25'],
    ['12\r', '12'],
    ['100+', '100+'],
  ])('prints the age %j', (age, printed) => {
    expect(formatAge(age)).toBe(printed)
  })

  it.each([null, '', 'Unknown', 'unknown', '?', '???', 'N/A', '-'])(
    'prints nothing for %j',
    (value) => {
      expect(formatAge(value)).toBe('')
      expect(isKnownValue(value)).toBe(false)
    }
  )

  it('names a country code and keeps a name', () => {
    expect(formatCountry('JP')).toBe('Japan')
    expect(formatCountry('Japan')).toBe('Japan')
    expect(formatCountry(null)).toBe('')
  })
})
