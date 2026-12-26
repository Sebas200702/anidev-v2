import { describe, expect, it } from 'vitest'
import { toWeekday } from '@anime/utils/jst'

describe('toWeekday', () => {
  it('reads singular and plural day names', () => {
    expect(toWeekday('Fridays')).toBe(5)
    expect(toWeekday('monday')).toBe(1)
  })

  it('never guesses a day', () => {
    expect(toWeekday('Unknown')).toBeNull()
    expect(toWeekday(null)).toBeNull()
    expect(toWeekday('')).toBeNull()
  })
})
