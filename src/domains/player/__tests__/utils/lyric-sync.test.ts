/**
 * Unit tests for the lyric sync helpers.
 *
 * @module domains/player/__tests__/utils/lyric-sync
 */
import {
  findActiveLine,
  fitLinesToDuration,
  getSyncQuality,
} from '@player/utils/lyric-timing'
import { describe, expect, it } from 'vitest'

const lines = [
  { timeMs: 10_000, text: 'a' },
  { timeMs: 100_000, text: 'b' },
  { timeMs: 200_000, text: 'c' },
]

describe('getSyncQuality', () => {
  it('is partial when the audio is over 15% shorter than the last timestamp', () => {
    expect(getSyncQuality(lines, 90)).toBe('partial')
    expect(getSyncQuality(lines, 169)).toBe('partial')
  })

  it('is full when the audio covers the lyrics (within 15%)', () => {
    expect(getSyncQuality(lines, 170)).toBe('full')
    expect(getSyncQuality(lines, 240)).toBe('full')
  })

  it('is unknown without a duration or timestamps', () => {
    expect(getSyncQuality(lines, 0)).toBe('unknown')
    expect(getSyncQuality(lines, Number.NaN)).toBe('unknown')
    expect(getSyncQuality([{ text: 'a' }], 90)).toBe('unknown')
  })
})

describe('fitLinesToDuration', () => {
  it('scales every timestamp by cut / last timestamp', () => {
    const fitted = fitLinesToDuration(lines, 100)
    expect(fitted.map((line) => line.timeMs)).toEqual([5000, 50_000, 100_000])
    expect(fitted[0].text).toBe('a')
  })

  it('returns the lines untouched when it cannot fit', () => {
    expect(fitLinesToDuration(lines, 0)).toBe(lines)
    const plain = [{ text: 'a' }]
    expect(fitLinesToDuration(plain, 100)).toBe(plain)
  })
})

describe('findActiveLine past the end', () => {
  it('keeps the final line active after its timestamp', () => {
    expect(findActiveLine(lines, 999_999)).toBe(2)
  })
})
