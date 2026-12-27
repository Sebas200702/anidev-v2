import { describe, expect, it } from 'vitest'
import { formatPartialDate } from '@people/utils/partial-date'

describe('formatPartialDate', () => {
  it.each([
    ['1998-12-25', 'December 25, 1998'],
    ['1998-12', 'December 1998'],
    ['1998', '1998'],
    ['--12-25', 'December 25'],
    ['--02-29', 'February 29'],
  ])('prints %s', (value, printed) => {
    expect(formatPartialDate(value)).toBe(printed)
  })

  it('prints short months on request', () => {
    expect(formatPartialDate('1980-01-21', 'short')).toBe('Jan 21, 1980')
    expect(formatPartialDate('--01-21', 'short')).toBe('Jan 21')
  })

  it.each([null, undefined, '', 'Unknown', '1998-13-01', '--02-30', '12-25'])(
    'prints nothing for %s',
    (value) => {
      expect(formatPartialDate(value)).toBe('')
    }
  )
})
