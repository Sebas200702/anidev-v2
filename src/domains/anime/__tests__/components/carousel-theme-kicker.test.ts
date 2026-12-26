/**
 * Tests for {@link formatThemeKicker}.
 *
 * @module domains/anime/__tests__/components/carousel-theme-kicker
 */
import {
  formatThemeKicker,
  getThemeKanji,
} from '@anime/components/anime-carousel/carousel-item/theme-kicker'
import { describe, expect, it } from 'vitest'

describe('formatThemeKicker', () => {
  it('names the genre and a closed year window', () => {
    expect(
      formatThemeKicker({ genre: 'Romance', years: { from: 2013, to: 2019 } })
    ).toEqual({ label: 'Popular Romance', detail: '2013–2019' })
  })

  it('ends an open window at now', () => {
    expect(
      formatThemeKicker({ genre: 'Action', years: { from: 2020 } })
    ).toEqual({ label: 'Popular Action', detail: '2020–Now' })
  })

  it('names only the genre when no years apply', () => {
    expect(formatThemeKicker({ genre: 'Drama' })).toEqual({
      label: 'Popular Drama',
    })
  })

  it('falls back to a plain popularity label', () => {
    expect(formatThemeKicker({})).toEqual({ label: 'Popular now' })
  })

  it('keeps the years when only they apply', () => {
    expect(formatThemeKicker({ years: { from: 2000, to: 2012 } })).toEqual({
      label: 'Popular',
      detail: '2000–2012',
    })
  })
})

describe('getThemeKanji', () => {
  it('names the drawn genre in Japanese', () => {
    expect(getThemeKanji({ genre: 'Action' })).toBe('アクション')
  })

  it('says "popular" without a genre or a known one', () => {
    expect(getThemeKanji({})).toBe('人気')
    expect(getThemeKanji({ genre: 'Unlisted' })).toBe('人気')
  })
})
