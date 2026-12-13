/**
 * Unit tests for the deterministic syllable weights and line syllables.
 *
 * @module domains/player/__tests__/utils/syllable-weights
 */
import {
  buildSyllableTiming,
  fitLinesToDuration,
  getLineSyllables,
  getSyllableLetters,
  splitWord,
} from '@player/utils/lyric-timing'
import { describe, expect, it } from 'vitest'

const texts = (word: string) => splitWord(word).pieces.map((p) => p.text)
const weights = (word: string) => splitWord(word).pieces.map((p) => p.weight)

describe('splitWord', () => {
  it('counts Latin vowel groups, min 1, and keeps the text intact', () => {
    expect(texts('hello')).toEqual(['hel', 'lo'])
    expect(texts('music')).toEqual(['mu', 'sic'])
    expect(texts('world').join('')).toBe('world')
    expect(weights('rhythm')).toEqual([1])
    expect(weights('kyou')).toEqual([1])
  })

  it('treats accented vowels as vowels', () => {
    expect(splitWord('canción').pieces.length).toBe(2)
  })

  it('counts kana mora; small ゃゅょ join the previous one', () => {
    expect(texts('きょう')).toEqual(['きょ', 'う'])
    expect(texts('がっこう')).toEqual(['が', 'っ', 'こ', 'う'])
    expect(texts('ラーメン')).toEqual(['ラ', 'ー', 'メ', 'ン'])
  })

  it('splits CJK ideographs and Hangul blocks one by one', () => {
    expect(texts('夜空')).toEqual(['夜', '空'])
    expect(texts('사랑해')).toEqual(['사', '랑', '해'])
  })

  it('counts punctuation as pauses, not syllables', () => {
    const { pieces, pauses } = splitWord('hey,')
    expect(pieces.map((p) => p.text).join('')).toBe('hey,')
    expect(pieces.reduce((sum, p) => sum + p.weight, 0)).toBe(1)
    expect(pauses).toBe(1)
  })
})

describe('buildSyllableTiming', () => {
  it('covers the text exactly and stays inside the window', () => {
    const words = buildSyllableTiming('hello big world', 1000, 4000)
    expect(words.map((w) => w.text)).toEqual(['hello', 'big', 'world'])
    for (const word of words) {
      expect(word.syllables?.map((s) => s.text).join('')).toBe(word.text)
      expect(word.startMs).toBeGreaterThanOrEqual(1000)
      expect(word.endMs).toBeLessThanOrEqual(4000)
    }
  })

  it('is monotonic and leaves a pause between words', () => {
    const words = buildSyllableTiming('one two', 0, 3000)
    expect(words[0].endMs).toBeLessThan(words[1].startMs)
    const syllables = words.flatMap((w) => w.syllables ?? [])
    for (let i = 1; i < syllables.length; i++)
      expect(syllables[i].startMs).toBeGreaterThanOrEqual(
        syllables[i - 1].endMs
      )
  })

  it('trims trailing silence: ~0.35 s per weight unit at most', () => {
    const words = buildSyllableTiming('hi', 0, 12_000)
    expect(words[0].endMs).toBeLessThanOrEqual(350)
  })

  it('is deterministic and returns [] for empty text', () => {
    expect(buildSyllableTiming('a b c', 0, 900)).toEqual(
      buildSyllableTiming('a b c', 0, 900)
    )
    expect(buildSyllableTiming('   ', 0, 900)).toEqual([])
  })
})

describe('getLineSyllables', () => {
  const window = { startMs: 1000, endMs: 5000 }

  it('falls back to weights when the line has no words', () => {
    const words = getLineSyllables({ timeMs: 1000, text: 'la la' }, window)
    expect(words).toHaveLength(2)
    expect(words[0].syllables?.length).toBe(1)
  })

  it('keeps real words and derives syllables inside each own window', () => {
    const line = {
      timeMs: 1000,
      text: 'hello world',
      words: [
        { text: 'hello', startMs: 1000, endMs: 2000 },
        { text: 'world', startMs: 3000, endMs: 3500 },
      ],
    }
    const words = getLineSyllables(line, window)
    expect(words.map((w) => [w.startMs, w.endMs])).toEqual([
      [1000, 2000],
      [3000, 3500],
    ])
    const syllables = words[0].syllables ?? []
    expect(syllables[0].startMs).toBe(1000)
    expect(syllables[syllables.length - 1].endMs).toBe(2000)
  })

  it('keeps real syllables untouched', () => {
    const syllables = [
      { text: 'he', startMs: 1000, endMs: 1200 },
      { text: 'llo', startMs: 1200, endMs: 1900 },
    ]
    const words = getLineSyllables(
      {
        timeMs: 1000,
        text: 'hello',
        words: [{ text: 'hello', startMs: 1000, endMs: 1900, syllables }],
      },
      window
    )
    expect(words[0].syllables).toEqual(syllables)
  })

  it('honours inline enhanced LRC tags', () => {
    const words = getLineSyllables(
      { timeMs: 1000, text: '<00:01.00>one <00:02.00>two' },
      window
    )
    expect(words.map((w) => [w.text, w.startMs])).toEqual([
      ['one', 1000],
      ['two', 2000],
    ])
    expect(words[0].syllables?.length).toBeGreaterThan(0)
  })

  it('uses line.endMs to bound the fallback', () => {
    const words = getLineSyllables(
      { timeMs: 1000, text: 'la la la la', endMs: 2000 },
      window
    )
    expect(words[words.length - 1].endMs).toBeLessThanOrEqual(2000)
  })
})

describe('fitLinesToDuration with words', () => {
  it('scales line, word and syllable times once', () => {
    const lines = [
      {
        timeMs: 5000,
        text: 'a b',
        words: [
          {
            text: 'a',
            startMs: 5000,
            endMs: 6000,
            syllables: [{ text: 'a', startMs: 5000, endMs: 6000 }],
          },
        ],
      },
      { timeMs: 10_000, text: 'c', endMs: 12_000 },
    ]
    const fitted = fitLinesToDuration(lines, 5)
    expect(fitted[0].timeMs).toBe(2500)
    expect(fitted[0].words?.[0]).toMatchObject({ startMs: 2500, endMs: 3000 })
    expect(fitted[0].words?.[0].syllables?.[0]).toMatchObject({
      startMs: 2500,
      endMs: 3000,
    })
    expect(fitted[1].endMs).toBe(6000)
  })
})

describe('getSyllableLetters', () => {
  const syl = (text: string, ms: number) => ({
    text,
    startMs: 0,
    endMs: ms,
  })

  it('splits only long Latin or Hangul syllables', () => {
    expect(getSyllableLetters(syl('aah', 900))).toEqual(['a', 'a', 'h'])
    expect(getSyllableLetters(syl('사', 900))).toEqual(['사'])
    expect(getSyllableLetters(syl('aah', 700))).toBeUndefined()
  })

  it('never splits CJK or kana, nor more than 12 letters', () => {
    expect(getSyllableLetters(syl('夜', 3000))).toBeUndefined()
    expect(getSyllableLetters(syl('あ', 3000))).toBeUndefined()
    expect(getSyllableLetters(syl('abcdefghijklm', 3000))).toBeUndefined()
    expect(getSyllableLetters(syl('abcdefghijkl', 3000))).toHaveLength(12)
  })

  it('keeps trailing punctuation on the last letter', () => {
    expect(getSyllableLetters(syl('oh,', 900))).toEqual(['o', 'h,'])
  })
})
