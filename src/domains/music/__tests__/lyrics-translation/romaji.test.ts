/**
 * Tests for deterministic kana to romaji conversion.
 *
 * @module domains/music/__tests__/lyrics-translation/romaji
 */
import { describe, expect, it } from 'vitest'
import { romanizeLines } from '@music/services/lyrics-translation/romaji'

describe('romanizeLines', () => {
  it('converts kana-only lines and keeps the line count', () => {
    const result = romanizeLines(['ながすぎる', 'カタカナ'])
    expect(result.status).toBe('ready')
    expect(result.lines).toEqual(['nagasugiru', 'katakana'])
  })

  it('skips lines with kanji, which kana tables cannot read', () => {
    const result = romanizeLines(['ながすぎる', '君の名は'])
    expect(result.lines).toEqual(['nagasugiru', undefined])
    expect(result.status).toBe('partial')
  })

  it('reports latin when the lyrics are already in latin script', () => {
    expect(romanizeLines(['Naga sugiru tabiji kara', 'x']).status).toBe('latin')
  })

  it('reports unavailable for japanese made only of kanji, or other scripts', () => {
    expect(romanizeLines(['君の名は', '我爱你']).status).toBe('unavailable')
    expect(romanizeLines(['사랑해']).status).toBe('unavailable')
    expect(romanizeLines([]).status).toBe('latin')
  })
})
