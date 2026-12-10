/**
 * Tests for the AnimeCard poster meta helpers.
 *
 * @module domains/anime/__tests__/components/anime-card-meta
 */
import { describe, expect, it } from 'vitest'
import {
  getAnimeCardMeta,
  getAnimeCardRankLabel,
} from '@anime/components/anime-card/meta'

describe('getAnimeCardMeta', () => {
  it('joins format, season with year and episode count', () => {
    expect(
      getAnimeCardMeta({ type: 'TV', season: 'fall', year: 2023, episodes: 28 })
    ).toBe('TV · Fall 2023 · 28 EP')
  })

  it('falls back to the year alone and skips unknown parts', () => {
    expect(
      getAnimeCardMeta({ type: 'Movie', season: null, year: 2016, episodes: 1 })
    ).toBe('Movie · 2016 · 1 EP')
    expect(getAnimeCardMeta({ type: 'Unknown', year: 0, episodes: null })).toBe(
      ''
    )
  })
})

describe('getAnimeCardRankLabel', () => {
  it('labels ranks inside the badge cap', () => {
    expect(getAnimeCardRankLabel(1)).toBe('#1')
    expect(getAnimeCardRankLabel(100)).toBe('#100')
  })

  it('hides missing or long-tail ranks', () => {
    expect(getAnimeCardRankLabel(null)).toBeUndefined()
    expect(getAnimeCardRankLabel(undefined)).toBeUndefined()
    expect(getAnimeCardRankLabel(101)).toBeUndefined()
  })
})
