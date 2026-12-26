/**
 * Unit tests for the quick-search preview facts and formatters.
 *
 * @module domains/search/__tests__/utils/preview-facts
 */
import { describe, expect, it } from 'vitest'
import {
  formatCompact,
  formatRange,
  formatSpan,
  getAge,
  getPreviewFacts,
  shortName,
  type AnimePreview,
} from '@search/utils/preview-facts'
import { getPreviewSubtitle } from '@search/components/quick-search/preview/subtitle'
import type { QuickSearchRow } from '@search/utils/search-rows'

const base = { thumb: 'poster', href: '/' } as const

const anime: QuickSearchRow = {
  ...base,
  id: 'anime-52991',
  type: 'anime',
  title: "Frieren: Beyond Journey's End",
  subtitle: 'Sousou no Frieren',
  meta: 'TV · FALL 2023 · 28 EP · MADHOUSE',
}

const animePreview: AnimePreview = {
  type: 'anime',
  imageUrl: '/a',
  synopsis: null,
  genres: [],
  titleJapanese: '葬送のフリーレン',
  duration: '25 min per ep',
  airedFrom: '2023-09-29',
  airedTo: '2024-03-22',
  broadcastDay: null,
  source: 'Manga',
  rating: null,
  scoredBy: 951697,
}

describe('preview formatters', () => {
  it('formats dates, counts, names and ages', () => {
    expect(formatRange('2023-09-29', '2024-03-22')).toBe('Sep ’23 → Mar ’24')
    expect(formatRange('2024-01-05', null)).toBe('Jan ’24 →')
    expect(formatSpan('2020-09-01', null)).toBe('Sep ’20')
    expect(formatCompact(951697)).toBe('952K')
    expect(formatCompact(7848)).toBe('7.8K')
    expect(shortName('Yamada, Kanehito')).toBe('K. Yamada')
    expect(getAge('1990-09-27', new Date(2026, 8, 26))).toBe(35)
    expect(getAge('1990-09-27', new Date(2026, 8, 27))).toBe(36)
  })
})

describe('getPreviewFacts', () => {
  it('reads anime facts from the row before the extras load', () => {
    expect(getPreviewFacts(anime, undefined)).toEqual([
      ['Season', 'Fall 2023'],
      ['Episodes', '28'],
      ['Studio', 'MADHOUSE'],
    ])
  })

  it('adds runtime and airing dates once the extras load', () => {
    expect(getPreviewFacts(anime, animePreview)).toEqual([
      ['Season', 'Fall 2023'],
      ['Episodes', '28 × 25 min'],
      ['Studio', 'MADHOUSE'],
      ['Aired', 'Sep ’23 → Mar ’24'],
    ])
  })
})

describe('getPreviewFacts of an unconfirmed premiere', () => {
  const aired = (
    status: string,
    airedFrom: string,
    airedTo: string | null = null
  ) =>
    getPreviewFacts(
      { ...anime, status },
      { ...animePreview, airedFrom, airedTo }
    ).find(([label]) => label === 'Aired')?.[1]

  it('says the date or the day is still to be announced', () => {
    expect(aired('Not yet aired', '2027-01-01')).toBe('2027 (date TBA)')
    expect(aired('Not yet aired', '2026-10-01', '2026-10-01')).toBe(
      'Oct 2026 (day TBA)'
    )
  })

  it('prints a movie that ends the day it starts once', () => {
    expect(aired('Not yet aired', '2026-10-10', '2026-10-10')).toBe('Oct ’26')
  })
})

describe('getPreviewSubtitle', () => {
  it('joins the romaji and the native title', () => {
    expect(getPreviewSubtitle(anime, animePreview)).toBe(
      'Sousou no Frieren · 葬送のフリーレン'
    )
    expect(getPreviewSubtitle(anime, undefined)).toBe('Sousou no Frieren')
  })
})
