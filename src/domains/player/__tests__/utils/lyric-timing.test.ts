/**
 * Unit tests for the karaoke line and word timing.
 *
 * @module domains/player/__tests__/utils/lyric-timing
 */
import { findActiveLine, getWordFill } from '@player/utils/lyric-timing'
import { describe, expect, it } from 'vitest'

const lines = [
  { timeMs: 1000, text: 'one' },
  { timeMs: 5000, text: 'two' },
  { timeMs: 9000, text: 'three' },
]

describe('findActiveLine', () => {
  it('is -1 before the first line', () => {
    expect(findActiveLine(lines, 500)).toBe(-1)
  })

  it('picks the last line that already started', () => {
    expect(findActiveLine(lines, 1000)).toBe(0)
    expect(findActiveLine(lines, 4999)).toBe(0)
    expect(findActiveLine(lines, 5000)).toBe(1)
    expect(findActiveLine(lines, 99_000)).toBe(2)
  })

  it('is -1 for unsynced lines and empty lists', () => {
    expect(findActiveLine([{ text: 'a' }, { text: 'b' }], 5000)).toBe(-1)
    expect(findActiveLine([], 5000)).toBe(-1)
  })

  it('applies the user offset: positive shows lines earlier', () => {
    expect(findActiveLine(lines, 4500, 600)).toBe(1)
    expect(findActiveLine(lines, 5200, -600)).toBe(0)
  })
})

describe('getWordFill', () => {
  it('is 0 before, linear inside and 1 after the word', () => {
    const word = { text: 'a', startMs: 1000, endMs: 3000 }
    expect(getWordFill(word, 500)).toBe(0)
    expect(getWordFill(word, 2000)).toBe(0.5)
    expect(getWordFill(word, 3500)).toBe(1)
  })
})
