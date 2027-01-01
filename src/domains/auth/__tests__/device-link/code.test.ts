/** Specs of the code and the QR a TV shows. */
import { describe, expect, it } from 'vitest'
import {
  buildQr,
  formatUserCode,
  normalizeUserCode,
} from '@auth/services/device-link/code'

describe('the code of a TV', () => {
  it('is printed in two groups', () => {
    expect(formatUserCode('ABCD2345')).toBe('ABCD-2345')
  })

  it('is read however it was typed', () => {
    expect(normalizeUserCode(' abcd 2345 ')).toBe('ABCD2345')
    expect(normalizeUserCode('ABCD-2345')).toBe('ABCD2345')
    expect(normalizeUserCode('¿?')).toBe('')
  })
})

describe('buildQr', () => {
  it('draws every dark module inside a clear margin', () => {
    const { size, path } = buildQr('https://example.test/link?code=ABCD-2345')
    const runs = [...path.matchAll(/M(\d+) (\d+)h(\d+)v1H\1z/g)]
    expect(runs.map(([run]) => run).join('')).toBe(path)
    // The finder pattern of a corner starts after the margin.
    expect(runs[0].slice(1)).toEqual(['2', '2', '7'])
    for (const [, x, , width] of runs)
      expect(Number(x) + Number(width)).toBeLessThanOrEqual(size - 2)
  })
})
