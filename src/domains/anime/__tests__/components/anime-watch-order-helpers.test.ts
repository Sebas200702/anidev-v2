/**
 * Tests for the AnimeWatchOrder pure helpers.
 *
 * @module domains/anime/__tests__/components/anime-watch-order-helpers
 */
import { describe, expect, it } from 'vitest'
import {
  formatWatchOrderPosition,
  getWatchOrderMeta,
  getWatchOrderProgress,
  getWatchOrderShortLabel,
  toWatchPathEntries,
} from '@anime/components/anime-watch-order/helpers'
import type { AnimeWatchOrderEntry } from '@anime/types'

const entry = (position: number, isCurrent = false): AnimeWatchOrderEntry => ({
  position,
  malId: position,
  title: `Anime ${position}`,
  titleEnglish: null,
  type: 'TV',
  episodes: 12,
  status: 'Finished Airing',
  premiered: 'Fall 2020',
  smallImageUrl: '',
  href: `/anime/${position}`,
  isCurrent,
})

describe('getWatchOrderMeta', () => {
  it('joins type, premiere and episode count', () => {
    expect(
      getWatchOrderMeta({ type: 'TV', premiered: 'Spring 2014', episodes: 24 })
    ).toBe('TV · Spring 2014 · 24 EP')
  })

  it('skips the parts the entry lacks', () => {
    expect(
      getWatchOrderMeta({ type: null, premiered: '2015', episodes: null })
    ).toBe('2015')
  })
})

describe('formatWatchOrderPosition', () => {
  it('pads to two digits', () => {
    expect(formatWatchOrderPosition(3, 7)).toBe('03')
  })

  it('pads to the widest position of long lists', () => {
    expect(formatWatchOrderPosition(4, 120)).toBe('004')
  })
})

describe('getWatchOrderProgress', () => {
  it('says where the viewer is in the order', () => {
    expect(getWatchOrderProgress([entry(1), entry(2, true), entry(3)])).toBe(
      "You're on 2 of 3"
    )
  })

  it('is undefined when no entry is current', () => {
    expect(getWatchOrderProgress([entry(1), entry(2)])).toBeUndefined()
  })
})

describe('getWatchOrderShortLabel', () => {
  it('is position/total for the hero shortcut', () => {
    expect(getWatchOrderShortLabel([entry(1), entry(2, true), entry(3)])).toBe(
      '2/3'
    )
  })

  it('is undefined when no entry is current', () => {
    expect(getWatchOrderShortLabel([entry(1), entry(2)])).toBeUndefined()
  })
})

describe('toWatchPathEntries', () => {
  it('pads the node and keeps the current title', () => {
    const [first, second] = toWatchPathEntries([entry(1), entry(2, true)])
    expect(first).toMatchObject({
      position: 1,
      label: '01',
      meta: 'TV · Fall 2020 · 12 EP',
      isCurrent: false,
    })
    expect(first.imageUrl).toContain('/media/anime/1/poster')
    expect(second.isCurrent).toBe(true)
  })
})
