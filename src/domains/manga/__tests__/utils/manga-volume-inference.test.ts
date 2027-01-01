import { createVolumeResolver } from '@manga/utils/manga-volume-inference'
import { describe, expect, it } from 'vitest'

type Row = { number: string; volume: string | null }

/** Catalog rows `from..to` of one volume, as Postgres returns numerics. */
const span = (from: number, to: number, volume: number | null): Row[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    number: `${from + i}.00`,
    volume: volume === null ? null : `${volume}.00`,
  }))

const resolveAll = (catalog: Row[], numbers: number[]) =>
  numbers.map(createVolumeResolver(catalog))

describe('createVolumeResolver', () => {
  it('keeps the volume the catalog lists', () => {
    expect(resolveAll(span(1, 5, 1), [3])).toEqual([1])
  })

  it('knows nothing of a work without volumes', () => {
    expect(resolveAll(span(1, 60, null), [1, 9.02, 53.6])).toEqual([
      null,
      null,
      null,
    ])
    expect(resolveAll([], [53.6])).toEqual([null])
  })

  describe('special chapters', () => {
    it('puts 9.02 and 53.6 with chapters 9 and 53, listed or not', () => {
      const catalog = [
        ...span(1, 9, 1),
        { number: '9.02', volume: null },
        ...span(10, 18, 2),
        ...span(50, 53, 6),
        ...span(54, 58, 7),
      ]
      expect(resolveAll(catalog, [9.02, 53.6, 55.5])).toEqual([1, 6, 7])
    })

    it('follows the last volume but not the uncollected tail', () => {
      const catalog = [...span(1, 9, 1), ...span(10, 12, null)]
      expect(resolveAll(catalog, [9.5, 10, 10.5])).toEqual([1, null, null])
    })

    it('never goes below an earlier part of the same chapter', () => {
      const catalog = [
        ...span(1, 9, 1),
        { number: '9.50', volume: '2.00' },
        ...span(10, 18, 2),
      ]
      expect(resolveAll(catalog, [9.2, 9.6])).toEqual([1, 2])
    })

    it('puts a prologue before volume 1 in volume 1', () => {
      expect(resolveAll(span(1, 9, 1), [0, 0.5])).toEqual([1, 1])
      expect(resolveAll(span(20, 28, 3), [0.5])).toEqual([null])
    })
  })

  describe('gaps', () => {
    it('fills a hole with the same volume on both sides', () => {
      const catalog = [...span(1, 3, 1), ...span(7, 9, 1)]
      expect(resolveAll(catalog, [4, 5.5, 6])).toEqual([1, 1, 1])
    })

    it('distrusts a volume far longer than any other', () => {
      const catalog = [...span(1, 2, 1), ...span(200, 201, 1)]
      expect(resolveAll(catalog, [3, 100, 199.5])).toEqual([null, null, null])
    })

    it('places missing volumes when the work has a fixed size', () => {
      const catalog = [
        ...span(1, 9, 1),
        ...span(10, 18, 2),
        ...span(19, 27, 3),
        ...span(28, 36, 4),
        ...span(55, 63, 7),
        ...span(64, 72, 8),
      ]
      expect(resolveAll(catalog, [37, 45, 45.5, 46, 54])).toEqual([
        5, 5, 5, 6, 6,
      ])
    })

    it('leaves no loose volumes inside a gap it cannot fill whole', () => {
      const catalog = [
        ...span(1, 8, 1),
        ...span(9, 17, 2),
        ...span(18, 27, 3),
        ...span(28, 36, 4),
        ...span(55, 63, 7),
        ...span(64, 72, 8),
      ]
      const chapters = [37, 38, 43, 44, 47, 48, 53, 54]
      expect(resolveAll(catalog, chapters)).toEqual(chapters.map(() => null))
    })

    it('still extends the volumes next to a gap it cannot fill whole', () => {
      const catalog = [
        ...span(1, 8, 1),
        ...span(9, 17, 2),
        ...span(18, 27, 3),
        ...span(28, 30, 4),
        ...span(55, 63, 7),
        ...span(64, 72, 8),
      ]
      expect(resolveAll(catalog, [31, 35, 40, 45, 54])).toEqual([
        4,
        4,
        null,
        null,
        null,
      ])
    })

    it('fills a gap that touches the newest volume', () => {
      const catalog = [
        ...span(1, 9, 1),
        ...span(10, 18, 2),
        ...span(19, 27, 3),
        ...span(28, 30, 4),
        ...span(37, 40, 5),
      ]
      expect(resolveAll(catalog, [31, 36, 41])).toEqual([4, 4, null])
    })

    it('does not guess from fewer than three complete volumes', () => {
      const catalog = [
        ...span(1, 9, 1),
        ...span(10, 18, 2),
        ...span(28, 36, 4),
        ...span(37, 45, 5),
      ]
      expect(resolveAll(catalog, [20])).toEqual([null])
    })

    it('does not guess when the gap does not fit the sizes seen', () => {
      const catalog = [
        ...span(1, 9, 1),
        ...span(10, 18, 2),
        ...span(19, 27, 3),
        ...span(28, 36, 4),
        ...span(80, 88, 6),
        ...span(89, 97, 7),
      ]
      expect(resolveAll(catalog, [37, 50, 79])).toEqual([null, null, null])
    })
  })
})
