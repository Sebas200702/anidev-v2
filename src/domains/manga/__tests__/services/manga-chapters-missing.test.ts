/**
 * Chapters with no source in the listed language are listed, never skipped.
 *
 * @module domains/manga/__tests__/services/manga-chapters-missing
 */
import { findMissing } from '@manga/services/manga-chapters/missing'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-url', () => ({ buildMediaUrl: () => '/m' }))

const items = (...numbers: number[]) =>
  numbers.map((number) => ({
    id: number * 10,
    number,
    language: 'es',
    title: null,
    pageCount: null,
    providers: [],
  }))
const catalog = (...numbers: number[]) =>
  numbers.map((number) => ({
    number: String(number),
    title: `T${number}`,
    volume: null,
    publishedAt: null,
    titleNative: null,
    publishedOfficial: false,
  }))
const missing = (
  ...args: Parameters<typeof findMissing> extends [number, ...infer Rest]
    ? Rest
    : never
) => findMissing(1, ...args).map(({ id }) => id)

describe('findMissing', () => {
  it('lists what the catalog has and the language lacks, newest first', () => {
    expect(missing(items(3, 1), catalog(1, 2, 2.5, 3, 4))).toEqual([
      'n4',
      'n2.5',
      'n2',
    ])
  })

  it('does not miss a chapter uploaded in parts', () => {
    expect(missing(items(1, 2.1, 2.2), catalog(1, 2))).toEqual([])
  })

  it('stops at the last chapter of a finished work', () => {
    expect(missing(items(1), catalog(1, 2, 3), 2)).toEqual(['n2'])
  })

  it('trusts the catalog over a jump in the numbering', () => {
    expect(missing(items(1, 3), catalog(1, 3))).toEqual([])
  })

  it('infers whole gaps without a catalog, not a misnumbered jump', () => {
    expect(missing(items(5, 2, 900), [])).toEqual(['n4', 'n3'])
  })
})
