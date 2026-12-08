import { describe, expect, it } from 'vitest'
import { assignPages } from '@anime/components/anime-media-gallery/pages'
import {
  countGridHoles,
  getTileSpan,
} from '@anime/components/anime-media-gallery/packing'

describe('countGridHoles', () => {
  it('finds no holes in a closed P, W, P, W band at 4 columns', () => {
    expect(countGridHoles(['tall', 'wide', 'tall', 'wide'], 4)).toBe(0)
  })

  it('packs the same band without holes at 2 columns (dense)', () => {
    expect(countGridHoles(['tall', 'wide', 'tall', 'wide'], 2)).toBe(0)
  })

  it('counts the cells two lone posters leave at 4 columns', () => {
    expect(countGridHoles(['tall', 'tall'], 4)).toBe(4)
  })

  it('spans the hero across every column from 4 columns', () => {
    expect(countGridHoles(['featured', 'wide', 'wide'], 4)).toBe(0)
    expect(countGridHoles(['featured', 'wide'], 2)).toBe(0)
  })

  it('closes a band with a block beside two stacked wide tiles', () => {
    expect(countGridHoles(['block', 'wide', 'wide'], 4)).toBe(0)
  })

  it('keeps the hero one row tall on the 2-column mobile grid', () => {
    expect(getTileSpan('featured', 2)).toEqual([2, 1])
    expect(getTileSpan('featured', 4)).toEqual([4, 2])
  })

  it('reports nothing for an empty grid', () => {
    expect(countGridHoles([], 4)).toBe(0)
  })
})

describe('assignPages', () => {
  it('splits a long gallery into pages that each end on a whole row', () => {
    const shapes = Array.from({ length: 10 }, () => 'wide' as const)
    const pages = assignPages(['featured', ...shapes], 4)

    expect(pages).toEqual([1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3])
  })

  it('stretches a page to the next whole row instead of leaving holes', () => {
    const shapes = ['tall', 'wide', 'tall', 'wide'] as const
    const bases = ['base', 'base', 'base', 'base'] as const
    const all = [...shapes, ...bases]
    const pages = assignPages(all, 3)

    expect(pages).toEqual([1, 1, 1, 1, 2, 2, 2, 2])

    for (let page = 1; page <= Math.max(...pages); page += 1) {
      const prefix = all.filter((_, index) => pages[index] <= page)
      expect(countGridHoles([...prefix], 4)).toBe(0)
      expect(countGridHoles([...prefix], 2)).toBe(0)
    }
  })

  it('folds a tail shorter than half a page into the last page', () => {
    const shapes = Array.from({ length: 9 }, () => 'base' as const)

    expect(assignPages(shapes, 4)).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 2])
  })
})
