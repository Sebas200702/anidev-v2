/**
 * Unit tests for the karaoke clock, active-line hysteresis and word clean-up.
 *
 * @module domains/player/__tests__/utils/lyric-clock
 */
import {
  LINE_HYSTERESIS_MS,
  LYRIC_LOOKAHEAD_MS,
  MAX_EXTRAPOLATE_MS,
  MIN_WORD_MS,
  createLyricClock,
  getAnchoredMs,
  normalizeWords,
  resolveLines,
  selectActiveLine,
} from '@player/utils/lyric-timing'
import { describe, expect, it } from 'vitest'

describe('getAnchoredMs', () => {
  const anchor = { position: 10, wallClock: 1000, rate: 1, isPlaying: true }
  it('extrapolates from the anchor', () => {
    expect(getAnchoredMs(anchor, 1200)).toBe(10_200)
  })
  it('caps a stale anchor (resume after a long pause)', () => {
    expect(getAnchoredMs(anchor, 60_000)).toBe(10_000 + MAX_EXTRAPOLATE_MS)
  })
  it('does not move while paused', () => {
    expect(getAnchoredMs({ ...anchor, isPlaying: false }, 5000)).toBe(10_000)
  })
})

describe('createLyricClock', () => {
  it('adds the lookahead and never goes back on a small re-anchor', () => {
    const clock = createLyricClock()
    let last = clock.read(5000, 0, true, 1)
    expect(last).toBe(5000 + LYRIC_LOOKAHEAD_MS)
    for (let frame = 1; frame <= 60; frame++) {
      const jitter = frame === 30 ? -40 : 0
      const value = clock.read(5000 + frame * 16 + jitter, frame * 16, true, 1)
      expect(value).toBeGreaterThanOrEqual(last)
      last = value
    }
  })
  it('snaps on a seek in either direction', () => {
    const clock = createLyricClock()
    clock.read(5000, 0, true, 1)
    expect(clock.read(60_000, 16, true, 1)).toBe(60_000 + LYRIC_LOOKAHEAD_MS)
    expect(clock.read(2000, 32, true, 1)).toBe(2000 + LYRIC_LOOKAHEAD_MS)
  })
  it('follows the anchor exactly while paused and re-primes on resume', () => {
    const clock = createLyricClock()
    clock.read(5000, 0, true, 1)
    expect(clock.read(5100, 5000, false, 1)).toBe(5100 + LYRIC_LOOKAHEAD_MS)
    expect(clock.read(5100, 5016, true, 1)).toBe(5100 + LYRIC_LOOKAHEAD_MS)
  })
})

const lines = [
  { timeMs: 1000, text: 'a' },
  { timeMs: 3000, text: 'b' },
  { timeMs: 5000, text: 'c' },
]

describe('selectActiveLine', () => {
  it('moves forward at once, once per boundary', () => {
    expect(selectActiveLine(lines, 2999, 0, 0)).toBe(0)
    expect(selectActiveLine(lines, 3000, 0, 0)).toBe(1)
  })
  it('keeps the line while the clock jitters just behind its start', () => {
    expect(selectActiveLine(lines, 3000 - LINE_HYSTERESIS_MS, 0, 1)).toBe(1)
    expect(selectActiveLine(lines, 2950, 0, 1)).toBe(1)
  })
  it('resyncs at once on a real seek back, even to the previous line', () => {
    expect(selectActiveLine(lines, 2000, 0, 1)).toBe(0)
    expect(selectActiveLine(lines, 4000, 0, 2)).toBe(1)
    expect(selectActiveLine(lines, 100, 0, 2)).toBe(-1)
  })
  it('picks the later start for repeated text and equal times', () => {
    const repeated = [
      { timeMs: 1000, text: 'x' },
      { timeMs: 2000, text: 'chorus' },
      { timeMs: 3000, text: 'y' },
      { timeMs: 4000, text: 'chorus' },
      { timeMs: 4000, text: 'chorus' },
    ]
    expect(selectActiveLine(repeated, 4100, 0, -1)).toBe(4)
    expect(selectActiveLine(repeated, 2100, 0, -1)).toBe(1)
  })
})

describe('normalizeWords', () => {
  const word = (text: string, startMs: number, endMs: number) => ({
    text,
    startMs,
    endMs,
  })
  it('gives zero-length words a duration and keeps order', () => {
    const out = normalizeWords(
      [word('a', 0, 500), word('b', 500, 500), word('c', 500, 500)],
      0,
      1000
    )
    for (const item of out)
      expect(item.endMs - item.startMs).toBeGreaterThanOrEqual(MIN_WORD_MS)
    for (const [i, item] of out.slice(1).entries())
      expect(item.startMs).toBeGreaterThanOrEqual(out[i].endMs)
  })
  it('clamps inside the window and drops overlaps', () => {
    const out = normalizeWords(
      [word('a', -200, 900), word('b', 400, 5000)],
      0,
      1000
    )
    expect(out[0].startMs).toBe(0)
    expect(out[1].startMs).toBeGreaterThanOrEqual(out[0].endMs)
    expect(out[1].endMs).toBeLessThanOrEqual(1000)
  })
  it('keeps a real pause between words', () => {
    const out = normalizeWords(
      [word('a', 0, 300), word('b', 700, 1000)],
      0,
      1000
    )
    expect(out[0].endMs).toBe(300)
    expect(out[1].startMs).toBe(700)
  })
  it('spreads evenly when the words cannot fit', () => {
    const out = normalizeWords(
      [word('a', 0, 0), word('b', 0, 0), word('c', 0, 0)],
      0,
      90
    )
    expect(out.map((w) => w.startMs)).toEqual([0, 30, 60])
  })
})

describe('resolveLines', () => {
  const raw = [
    { timeMs: 1000, text: 'a' },
    { timeMs: 100_000, text: 'b' },
  ]
  const base = { lines: raw, durationSec: 40, isSynced: true, isFitted: true }
  it('fits raw lyrics to a short cut', () => {
    const out = resolveLines({ ...base, isAligned: false })
    expect(out.quality).toBe('partial')
    expect(out.lines[1].timeMs).toBe(40_000)
  })
  it('never fits or warns on an aligned cut', () => {
    const out = resolveLines({ ...base, isAligned: true })
    expect(out.quality).toBe('unknown')
    expect(out.isFitActive).toBe(false)
    expect(out.lines).toBe(raw)
  })
})
