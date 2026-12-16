/**
 * Unit tests for the word-sync quality score, anchored rebuild and gate.
 *
 * @module domains/player/__tests__/utils/lyric-word-sync
 */
import {
  planLyricSync,
  rebuildWords,
  scoreLineTiming,
} from '@player/utils/lyric-timing'
import type { LyricLine, LyricWord } from '@player/utils/lyric-timing'
import { describe, expect, it } from 'vitest'

const word = (text: string, startMs: number, endMs: number): LyricWord => ({
  text,
  startMs,
  endMs,
})

/** Well-timed line: irregular durations, ASR words equal the text. */
const good: LyricLine = {
  timeMs: 1000,
  endMs: 5000,
  text: 'Nobody got you the way',
  words: [
    word('Nobody', 1000, 1830),
    word('got', 1830, 2210),
    word('you', 2290, 2610),
    word('the', 2700, 3050),
    word('way', 3120, 4980),
  ],
}

const window = { startMs: 1000, endMs: 5000 }

describe('rebuildWords', () => {
  it('uses the displayed tokens and anchors them to matching ASR words', () => {
    const result = rebuildWords(good.text, good.words ?? [], 1000, 5000)
    expect(result.words.map((entry) => entry.text)).toEqual(
      good.text.split(' ')
    )
    expect(result.anchored).toBe(5)
    expect(result.words[1].startMs).toBe(1830)
  })

  it('does not anchor a substituted word and interpolates it', () => {
    const asr = [
      word('Whatever', 1000, 2000),
      word('demons', 2000, 3000),
      word('you', 3000, 3500),
      word('are', 3500, 3900),
      word('fainting', 3900, 5000),
    ]
    const result = rebuildWords(
      'Whatever demons you are fighting',
      asr,
      1000,
      5000
    )
    expect(result.anchored).toBe(4)
    const last = result.words[4]
    expect(last.text).toBe('fighting')
    expect(last.startMs).toBeGreaterThanOrEqual(3900)
    expect(last.endMs).toBe(5000)
  })

  it('joins character-level ASR words into one displayed token', () => {
    const asr = [
      word('あ', 0, 500),
      word('り', 500, 1000),
      word('が', 1000, 1600),
      word('空', 2000, 3000),
    ]
    const result = rebuildWords('ありが 空', asr, 0, 3000)
    expect(result.anchored).toBe(2)
    expect(result.words[0]).toMatchObject({ text: 'ありが', startMs: 0 })
    expect(result.words[0].endMs).toBe(1600)
    expect(result.words[1].startMs).toBe(2000)
  })

  it('keeps words ordered, inside the window and at least 90 ms', () => {
    const result = rebuildWords('a b c d', [], 0, 4000)
    result.words.forEach((entry, index) => {
      expect(entry.endMs - entry.startMs).toBeGreaterThanOrEqual(90)
      if (index > 0)
        expect(entry.startMs).toBeGreaterThanOrEqual(
          result.words[index - 1].endMs
        )
    })
    expect(result.words[0].startMs).toBe(0)
    expect(result.words.at(-1)?.endMs).toBe(4000)
    expect(result.anchored).toBe(0)
  })
})

describe('scoreLineTiming', () => {
  it('scores a clean line high', () => {
    expect(scoreLineTiming(good, window).score).toBeGreaterThan(0.8)
  })

  it('penalises time-step quantised starts', () => {
    const words = ['a', 'b', 'c', 'd', 'e', 'f'].map((text, index) =>
      word(text, 1000 + index * 500, 1500 + index * 500)
    )
    const line = { timeMs: 1000, endMs: 4000, text: 'a b c d e f', words }
    expect(
      scoreLineTiming(line, { startMs: 1000, endMs: 4000 }).score
    ).toBeLessThan(0.6)
  })

  it('penalises clamped, near zero-length words', () => {
    const words = [
      word('one', 1000, 1090),
      word('two', 1090, 1180),
      word('three', 1180, 1270),
      word('four', 1270, 4900),
    ]
    const line = {
      timeMs: 1000,
      endMs: 5000,
      text: 'one two three four',
      words,
    }
    expect(scoreLineTiming(line, window).score).toBeLessThan(0.6)
  })

  it('penalises words that do not match the lyric text', () => {
    const line = {
      ...good,
      text: 'Completely different sentence here today',
    }
    expect(scoreLineTiming(line, window).score).toBeLessThan(0.5)
  })

  it('scores a line without words as 0', () => {
    expect(scoreLineTiming({ timeMs: 0, text: 'x y' }, window).score).toBe(0)
  })
})

describe('planLyricSync', () => {
  const bad: LyricLine = {
    timeMs: 5000,
    endMs: 9000,
    text: 'one two three four',
    words: [
      word('one', 5000, 5090),
      word('two', 5090, 5180),
      word('three', 5180, 5270),
      word('four', 5270, 8900),
    ],
  }
  const shifted = (line: LyricLine, by: number): LyricLine => ({
    ...line,
    timeMs: (line.timeMs ?? 0) + by,
    endMs: (line.endMs ?? 0) + by,
    words: line.words?.map((entry) => ({
      ...entry,
      startMs: entry.startMs + by,
      endMs: entry.endMs + by,
    })),
  })
  const lines = [good, bad, shifted(good, 8000)]

  it('keeps word sync on good lines and falls back on bad ones', () => {
    const plan = planLyricSync(lines, 'auto')
    expect(plan.map((entry) => entry.mode)).toEqual(['word', 'line', 'word'])
    expect(plan[0].words?.length).toBe(5)
    expect(plan[1].words).toBeUndefined()
  })

  it('goes line-only for the whole song when the average is too low', () => {
    const poor = [bad, shifted(bad, 4000), shifted(good, 8000)]
    expect(planLyricSync(poor, 'auto').every((e) => e.mode === 'line')).toBe(
      true
    )
  })

  it('honours the forced modes', () => {
    expect(planLyricSync(lines, 'line').every((e) => e.mode === 'line')).toBe(
      true
    )
    expect(planLyricSync(lines, 'word')[1].mode).toBe('word')
  })

  it('treats lines without words as line mode', () => {
    expect(planLyricSync([{ timeMs: 0, text: 'plain' }], 'word')[0].mode).toBe(
      'line'
    )
  })
})
