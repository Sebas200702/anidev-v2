/**
 * Tests for the mini-player layout selection.
 *
 * @module domains/player/__tests__/utils/mini-variant
 */
import { formatPageCounter, getMiniVariant } from '@player/utils/mini-variant'
import { describe, expect, it } from 'vitest'

describe('getMiniVariant', () => {
  it('gives manga the reader layout and everything else the media one', () => {
    expect(getMiniVariant('manga')).toBe('reader')
    for (const kind of ['episode', 'music', 'trailer'] as const)
      expect(getMiniVariant(kind)).toBe('media')
  })
})

describe('formatPageCounter', () => {
  it('is one-based and unpadded', () => {
    expect(formatPageCounter(0, 25)).toBe('1 / 25')
    expect(formatPageCounter(11, 48)).toBe('12 / 48')
  })

  it('clamps to the chapter and is empty while it loads', () => {
    expect(formatPageCounter(99, 25)).toBe('25 / 25')
    expect(formatPageCounter(0, 0)).toBe('')
  })
})
