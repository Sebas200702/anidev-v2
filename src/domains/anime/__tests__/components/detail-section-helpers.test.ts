import { describe, expect, it } from 'vitest'
import { getDetailSectionNumber } from '@anime/components/detail-section/helpers'

describe('getDetailSectionNumber', () => {
  it('numbers sections in tab order, zero-padded', () => {
    expect(getDetailSectionNumber('overview')).toBe('01')
    expect(getDetailSectionNumber('music')).toBe('04')
    expect(getDetailSectionNumber('related')).toBe('06')
  })

  it('returns undefined for an id that is not a tab', () => {
    expect(getDetailSectionNumber('information')).toBeUndefined()
  })
})
