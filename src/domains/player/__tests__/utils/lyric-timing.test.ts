/**
 * Unit tests for the karaoke line and word timing.
 *
 * @module domains/player/__tests__/utils/lyric-timing
 */
import {
  findActiveLine,
  getLineProgress,
  getWordFill,
  parseWords,
} from '@player/utils/lyric-timing'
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

describe('getLineProgress', () => {
  it('fills from the line start to the next line', () => {
    expect(getLineProgress(lines, 0, 3000)).toBe(0.5)
    expect(getLineProgress(lines, 0, 1000)).toBe(0)
  })

  it('caps the last line at a default length', () => {
    expect(getLineProgress(lines, 2, 9000 + 2500)).toBeGreaterThan(0)
    expect(getLineProgress(lines, 2, 60_000)).toBe(1)
  })

  it('is 0 for a missing line', () => {
    expect(getLineProgress(lines, -1, 3000)).toBe(0)
  })
})

describe('parseWords', () => {
  it('spreads the words over the line by length', () => {
    const words = parseWords('aa bbbb', 0, 6000)
    expect(words.map((word) => word.text)).toEqual(['aa', 'bbbb'])
    expect(words[0]).toMatchObject({ startMs: 0, endMs: 2000 })
    expect(words[1]).toMatchObject({ startMs: 2000, endMs: 6000 })
  })

  it('uses enhanced LRC word tags when present', () => {
    const words = parseWords('<00:01.00>Hello <00:02.50>world', 1000, 4000)
    expect(words.map((word) => word.text)).toEqual(['Hello', 'world'])
    expect(words[0]).toMatchObject({ startMs: 1000, endMs: 2500 })
    expect(words[1]).toMatchObject({ startMs: 2500, endMs: 4000 })
  })

  it('keeps a line without spaces as one word', () => {
    expect(parseWords('こんにちは', 0, 2000)).toHaveLength(1)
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
