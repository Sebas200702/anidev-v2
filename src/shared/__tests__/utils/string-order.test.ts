import { compareCodePoints, slugify } from '@utils/string'
import { formatDuration } from '@components/quick-search/preview/format'
import { describe, expect, it } from 'vitest'

describe('compareCodePoints', () => {
  it('orders by code point, like the default sort, not by locale', () => {
    const values = ['b', 'B', 'a', '10', '9', 'á']
    expect([...values].sort(compareCodePoints)).toEqual([...values].sort())
  })

  it('treats equal values as equal', () => {
    expect(compareCodePoints('x', 'x')).toBe(0)
  })
})

describe('slugify', () => {
  it('drops leading and trailing separators', () => {
    expect(slugify('  --Shonen Jump!!  ')).toBe('shonen-jump')
    expect(slugify('---')).toBe('')
  })
})

describe('formatDuration', () => {
  it('drops the per-episode suffix', () => {
    expect(formatDuration('25 min per ep')).toBe('25 min')
    expect(formatDuration('24 min per ep.')).toBe('24 min')
    expect(formatDuration('1 hr 50 min')).toBe('1 hr 50 min')
    expect(formatDuration(null)).toBeUndefined()
  })
})
