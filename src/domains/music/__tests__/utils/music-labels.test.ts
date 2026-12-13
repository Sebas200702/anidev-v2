/**
 * Tests for the labels of the song page.
 *
 * @module domains/music/__tests__/utils/music-labels
 */
import { describe, expect, it } from 'vitest'
import {
  formatEpisodesText,
  formatMusicDuration,
  formatPlayCount,
  getSeasonLabel,
  getThemeBadge,
  getThemeKind,
} from '@music/utils/music-labels'

describe('formatMusicDuration', () => {
  it('formats seconds as m:ss', () => {
    expect(formatMusicDuration(89)).toBe('1:29')
    expect(formatMusicDuration(222)).toBe('3:42')
    expect(formatMusicDuration(5)).toBe('0:05')
  })

  it('returns undefined without a usable duration', () => {
    expect(formatMusicDuration(null)).toBeUndefined()
    expect(formatMusicDuration(0)).toBeUndefined()
    expect(formatMusicDuration(-3)).toBeUndefined()
  })
})

describe('theme labels', () => {
  it('builds the short badge with the theme number', () => {
    expect(getThemeBadge('ED', 1)).toBe('ED 1')
    expect(getThemeBadge('OP', null)).toBe('OP')
    expect(getThemeBadge('UNK', 2)).toBeUndefined()
  })

  it('builds the kind label shown in the hero', () => {
    expect(getThemeKind('ED', 1)).toBe('Ending 1')
    expect(getThemeKind('OP', null)).toBe('Opening')
    expect(getThemeKind('UNK', null)).toBe('Tema')
  })
})

describe('getSeasonLabel', () => {
  it('names the season in Spanish with the year', () => {
    expect(getSeasonLabel('fall', 2023)).toBe('Otoño 2023')
    expect(getSeasonLabel('spring', 2024)).toBe('Primavera 2024')
  })

  it('falls back to the year alone or nothing', () => {
    expect(getSeasonLabel(null, 2023)).toBe('2023')
    expect(getSeasonLabel('winter', null)).toBeUndefined()
    expect(getSeasonLabel('autumn?', 2020)).toBe('2020')
  })
})

describe('formatEpisodesText', () => {
  it('prefixes numeric ranges with "Episodios"', () => {
    expect(formatEpisodesText('2-28')).toBe('Episodios 2-28')
    expect(formatEpisodesText(' 1, 3-5 ')).toBe('Episodios 1, 3-5')
  })

  it('keeps free text that already says what it is', () => {
    expect(formatEpisodesText('eps 1-26')).toBe('eps 1-26')
  })

  it('hides an empty value', () => {
    expect(formatEpisodesText('')).toBeUndefined()
    expect(formatEpisodesText('  ')).toBeUndefined()
    expect(formatEpisodesText(null)).toBeUndefined()
  })
})

describe('formatPlayCount', () => {
  it('writes thousands compactly', () => {
    expect(formatPlayCount(0)).toBe('0')
    expect(formatPlayCount(950)).toBe('950')
    expect(formatPlayCount(1250)).toBe('1,2 mil')
    expect(formatPlayCount(18400)).toBe('18 mil')
    expect(formatPlayCount(2_300_000)).toBe('2,3 M')
  })
})
