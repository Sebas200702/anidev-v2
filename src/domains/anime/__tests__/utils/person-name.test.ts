import { describe, expect, it } from 'vitest'
import { formatPersonName } from '@anime/utils/person-name'

describe('formatPersonName', () => {
  it("reorders MAL's 'Family, Given' into reading order", () => {
    expect(formatPersonName('Spiegel, Spike')).toBe('Spike Spiegel')
  })

  it('keeps single-part names', () => {
    expect(formatPersonName('Ein')).toBe('Ein')
  })

  it('leaves names with more than one comma untouched', () => {
    expect(formatPersonName('Smith, Jr., John')).toBe('Smith, Jr., John')
  })
})
