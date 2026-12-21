/**
 * Stored and numbered chapter ids.
 *
 * @module domains/manga/__tests__/utils/manga-chapter-id
 */
import { describe, expect, it } from 'vitest'
import {
  parseChapterId,
  toNumberedChapterId,
} from '@manga/utils/manga-chapter-id'

describe('parseChapterId', () => {
  it('reads stored and numbered ids', () => {
    expect(parseChapterId('42')).toEqual({ kind: 'stored', id: 42 })
    expect(parseChapterId(toNumberedChapterId(10.5))).toEqual({
      kind: 'numbered',
      number: 10.5,
    })
    expect(parseChapterId('n0')).toEqual({ kind: 'numbered', number: 0 })
  })

  it('rejects anything else', () => {
    for (const value of [
      undefined,
      '',
      '0',
      '-1',
      '1.5',
      '9999999999',
      'n',
      'n-1',
      'n1e3',
      'n1.234',
    ]) {
      expect(parseChapterId(value)).toBeUndefined()
    }
  })
})
