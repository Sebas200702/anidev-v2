import { describe, expect, it } from 'vitest'
import { formatYears, groupFacts, listValue } from '@people/utils/entity-facts'

describe('groupFacts', () => {
  it('groups by kind in row order, dropping blanks, unknowns and repeats', () => {
    expect(
      groupFacts([
        { kind: 'award', value: 'Seiyu Award' },
        { kind: 'occupation', value: ' singer ' },
        { kind: 'award', value: 'seiyu award' },
        { kind: 'award', value: 'Unknown' },
        { kind: 'agency', value: ' ' },
      ])
    ).toEqual({ award: ['Seiyu Award'], occupation: ['singer'] })
  })
})

describe('listValue', () => {
  it('joins the values and counts what it leaves out', () => {
    expect(listValue(['a', 'b'])).toBe('a, b')
    expect(listValue(['a', 'b', 'c', 'd'], 2)).toBe('a, b +2 more')
    expect(listValue(undefined)).toBe('')
  })
})

describe('formatYears', () => {
  it('says only what is known', () => {
    expect(formatYears(2001, 2010)).toBe('2001 – 2010')
    expect(formatYears(2001, null)).toBe('Since 2001')
    expect(formatYears(null, 2010)).toBe('Until 2010')
    expect(formatYears(null, null)).toBe('')
    expect(formatYears(0, undefined)).toBe('')
  })
})
