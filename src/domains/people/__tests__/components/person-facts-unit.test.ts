import { describe, expect, it } from 'vitest'
import { unit } from '@people/components/person-details/facts'

describe('unit', () => {
  it('says one of a thing in the singular', () => {
    expect(unit(1, 'songs')).toBe('1 song')
    expect(unit(1, 'characters')).toBe('1 character')
    expect(unit(2, 'songs')).toBe('2 songs')
    expect(unit(1, 'anime')).toBe('1 anime')
    expect(unit(0, 'songs')).toBe('')
  })
})
