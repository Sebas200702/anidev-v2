/**
 * Tests for the work-card helpers.
 *
 * @module domains/people/__tests__/components/work-card-helpers
 */
import { describe, expect, it } from 'vitest'
import { getWorkHref, getWorkMeta } from '@people/components/work-card/helpers'

describe('getWorkHref', () => {
  it('links the canonical slug URL of an anime', () => {
    expect(
      getWorkHref({ medium: 'anime', malId: 1, title: 'Cowboy Bebop' })
    ).toBe('/anime/1/cowboy-bebop')
  })

  it('links the canonical slug URL of a manga', () => {
    expect(getWorkHref({ medium: 'manga', malId: 2, title: 'Berserk' })).toBe(
      '/manga/2/berserk'
    )
  })

  it('falls back to the bare id URL when the title has no slug', () => {
    expect(getWorkHref({ medium: 'anime', malId: 9, title: '???' })).toBe(
      '/anime/9'
    )
  })
})

describe('getWorkMeta', () => {
  it('labels the medium', () => {
    expect(getWorkMeta({ medium: 'manga' })).toBe('Manga')
  })
})
