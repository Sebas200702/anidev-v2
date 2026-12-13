/**
 * Tests for splitting lyric lines into translatable CJK segments.
 *
 * @module domains/music/__tests__/lyrics-translation/segments
 */
import { describe, expect, it } from 'vitest'
import {
  recomposeLine,
  splitSegments,
} from '@music/services/lyrics-translation/segments'

describe('splitSegments', () => {
  it('never marks latin-only lines as translatable', () => {
    expect(splitSegments('Anytime anywhere yah').cjk).toEqual([])
  })

  it('takes the whole line when it is Japanese', () => {
    expect(splitSegments('大袈裟に泣いて').cjk).toEqual(['大袈裟に泣いて'])
  })

  it('separates parenthetical Japanese from latin text', () => {
    const { cjk } = splitSegments('Anytime anywhere yah (どこにいても)')
    expect(cjk).toEqual(['どこにいても'])
  })
})

describe('recomposeLine', () => {
  it('replaces only the CJK segments, keeping the latin ones', () => {
    const parts = splitSegments('Anytime anywhere yah (どこにいても)')
    expect(recomposeLine(parts, ['wherever I am'])).toBe(
      'Anytime anywhere yah (wherever I am)'
    )
  })

  it('returns null when every segment failed, keeps original for partial', () => {
    const mixed = splitSegments('yah (どこにいても) ok (君)')
    expect(recomposeLine(mixed, [null, null])).toBeNull()
    expect(recomposeLine(mixed, ['x', null])).toBe('yah (x) ok (君)')
    expect(recomposeLine(splitSegments('ながい'), [null])).toBeNull()
  })

  it('returns the line itself when there is nothing to translate', () => {
    expect(recomposeLine(splitSegments('la la la'), [])).toBe('la la la')
  })
})
