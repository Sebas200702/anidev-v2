/**
 * Tests for the LRC parser and translation merge.
 *
 * @module domains/music/__tests__/lyrics/lrc-parser
 */
import { describe, expect, it } from 'vitest'
import {
  mergeTranslation,
  parseLrc,
} from '@music/services/music-lyrics/lrc-parser'

describe('parseLrc', () => {
  it('parses [mm:ss.xx] and [mm:ss.xxx] timestamps', () => {
    expect(parseLrc('[00:12.34]a\n[01:02.345]b')).toEqual([
      { timeMs: 12340, text: 'a' },
      { timeMs: 62345, text: 'b' },
    ])
  })

  it('drops credit lines that are not sung', () => {
    expect(
      parseLrc('[00:00.00]作词 : milet\n[00:01.00]作曲：milet\n[00:09.00]real')
    ).toEqual([{ timeMs: 9000, text: 'real' }])
  })

  it('expands multiple timestamps on one line, sorted by time', () => {
    expect(parseLrc('[00:30.00][00:10.00]chorus\n[00:20.00]x')).toEqual([
      { timeMs: 10000, text: 'chorus' },
      { timeMs: 20000, text: 'x' },
      { timeMs: 30000, text: 'chorus' },
    ])
  })

  it('ignores metadata tags and untimed text', () => {
    expect(parseLrc('[ar:Artist]\n[ti:Song]\nplain\n[00:01.00]ok')).toEqual([
      { timeMs: 1000, text: 'ok' },
    ])
  })

  it('returns an empty list for untimed lyrics', () => {
    expect(parseLrc('just\nplain text')).toEqual([])
  })
})

describe('mergeTranslation', () => {
  it('attaches the translation line with the same timeMs', () => {
    const merged = mergeTranslation(
      [
        { timeMs: 1000, text: 'a' },
        { timeMs: 2000, text: 'b' },
      ],
      [{ timeMs: 2000, text: 'B!' }]
    )
    expect(merged).toEqual([
      { timeMs: 1000, text: 'a' },
      { timeMs: 2000, text: 'b', translation: 'B!' },
    ])
  })
})
