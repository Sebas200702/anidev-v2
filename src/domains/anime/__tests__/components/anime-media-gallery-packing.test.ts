import { describe, expect, it } from 'vitest'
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
