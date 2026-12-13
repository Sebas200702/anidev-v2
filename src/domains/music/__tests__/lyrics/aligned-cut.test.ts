/**
 * Unit tests for the clean-up of aligned cut timings.
 *
 * @module domains/music/__tests__/lyrics/aligned-cut
 */
import type { MusicLyricCutRow } from '@db/schemas/music-lyrics'
import { mapAlignedCut } from '@music/services/music-lyrics/helpers'
import { describe, expect, it } from 'vitest'

const word = (text: string, startMs: number, endMs: number) => ({
  text,
  startMs,
  endMs,
})

const cut = (lines: unknown[]) =>
  ({ confidence: 0.9, lines }) as unknown as MusicLyricCutRow

describe('mapAlignedCut timing', () => {
  it('sorts lines by time and ends each one before the next starts', () => {
    const { lines } = mapAlignedCut(
      cut([
        { timeMs: 5000, endMs: 9000, text: 'b' },
        { timeMs: 1000, endMs: 6000, text: 'a' },
      ]),
      'x'
    )
    expect(lines.map((line) => line.text)).toEqual(['a', 'b'])
    expect(lines[0].endMs).toBe(5000)
    expect(lines[1].endMs).toBe(9000)
  })

  it('gives zero-length words a duration, in order, inside the line', () => {
    const { lines } = mapAlignedCut(
      cut([
        {
          timeMs: 0,
          endMs: 2000,
          text: 'a b c',
          words: [word('a', 0, 800), word('b', 800, 800), word('c', 800, 800)],
        },
      ]),
      'x'
    )
    const words = lines[0].words ?? []
    for (const item of words) expect(item.endMs).toBeGreaterThan(item.startMs)
    for (const [i, item] of words.slice(1).entries())
      expect(item.startMs).toBeGreaterThanOrEqual(words[i].endMs)
    expect(words[2].endMs).toBeLessThanOrEqual(2000)
  })

  it('leaves lines without words or end untouched', () => {
    const { lines } = mapAlignedCut(cut([{ timeMs: 10, text: 'a' }]), 'x')
    expect(lines[0]).toEqual({ timeMs: 10, text: 'a' })
  })
})
