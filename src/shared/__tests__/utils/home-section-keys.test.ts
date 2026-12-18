/**
 * Tests for the stable keys of the home sections.
 *
 * @module shared/__tests__/utils/home-section-keys
 */
import {
  getHomeShelfKey,
  HOME_SECTION_KEYS,
  getHomeShelfSlotKey,
} from '@utils/home-sections'
import { describe, expect, it } from 'vitest'

describe('home section keys', () => {
  it('names every block of the home once', () => {
    expect(HOME_SECTION_KEYS).toEqual([
      'spotlight',
      'continue',
      'banner',
      'dossier',
      'shelf-anime-1',
      'shelf-manga',
      'shelf-anime-2',
      'shelf-music',
      'search-cta',
    ])
    expect(new Set(HOME_SECTION_KEYS).size).toBe(HOME_SECTION_KEYS.length)
  })

  it('puts the continue section second by default, below the first section', () => {
    expect(HOME_SECTION_KEYS.indexOf('continue')).toBe(1)
  })

  it('numbers a shelf only when its catalog has several', () => {
    expect(getHomeShelfKey('anime', 1)).toBe('shelf-anime-2')
    expect(getHomeShelfKey('music', 0)).toBe('shelf-music')
  })

  it('keys a shelf by its slot in the layout, wherever the others went', () => {
    expect([0, 1, 2, 3].map((slot) => getHomeShelfSlotKey(slot))).toEqual([
      'shelf-anime-1',
      'shelf-manga',
      'shelf-anime-2',
      'shelf-music',
    ])
  })
})
