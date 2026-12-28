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
  it('joins format and season with year, without the episode count', () => {
    const record = { type: 'TV', season: 'fall', year: 2023, episodes: 28 }

    expect(getAnimeCardMeta(record)).toBe('TV · Fall 2023')
  })

  it('falls back to the year alone and skips unknown parts', () => {
    expect(getAnimeCardMeta({ type: 'Movie', season: null, year: 2016 })).toBe(
      'Movie · 2016'
    )
    expect(getAnimeCardMeta({ type: 'Unknown', year: 0 })).toBe('')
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
