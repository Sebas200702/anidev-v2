/**
 * Unit tests for the word splitter that weights rebuilt word timing, and
 * the fit of word times to a shorter cut.
 *
 * @module domains/player/__tests__/utils/syllable-split
 */
import { fitLinesToDuration, splitWord } from '@player/utils/lyric-timing'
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
    expect(splitWord('canción').pieces).toHaveLength(2)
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

describe('fitLinesToDuration with words', () => {
  it('scales line and word times once', () => {
    const lines = [
      {
        timeMs: 5000,
        text: 'a b',
        words: [{ text: 'a', startMs: 5000, endMs: 6000 }],
      },
      { timeMs: 10_000, text: 'c', endMs: 12_000 },
    ]
    const fitted = fitLinesToDuration(lines, 5)
    expect(fitted[0].timeMs).toBe(2500)
    expect(fitted[0].words?.[0]).toMatchObject({ startMs: 2500, endMs: 3000 })
    expect(fitted[1].endMs).toBe(6000)
  })
})
