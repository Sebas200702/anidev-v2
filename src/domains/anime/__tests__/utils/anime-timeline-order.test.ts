/**
 * Tests for the timeline order URL helpers.
 *
 * @module domains/anime/__tests__/utils/anime-timeline-order
 */
import {
  parseAnimeTimelineOrder,
  withTimelineOrder,
} from '@anime/utils/anime-timeline-order'
import { describe, expect, it } from 'vitest'

describe('parseAnimeTimelineOrder', () => {
  it('honors only story', () => {
    expect(parseAnimeTimelineOrder('story')).toBe('story')
    expect(parseAnimeTimelineOrder('release')).toBe('release')
    expect(parseAnimeTimelineOrder('STORY')).toBe('release')
    expect(parseAnimeTimelineOrder(null)).toBe('release')
    expect(parseAnimeTimelineOrder(undefined)).toBe('release')
  })
})

describe('withTimelineOrder', () => {
  it('adds the query only for story', () => {
    expect(withTimelineOrder('/anime/1/x', 'story')).toBe(
      '/anime/1/x?order=story'
    )
    expect(withTimelineOrder('/anime/1/x', 'release')).toBe('/anime/1/x')
  })
})
