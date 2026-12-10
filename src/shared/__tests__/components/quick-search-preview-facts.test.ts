/**
 * Unit tests for the quick-search preview facts and formatters.
 *
 * @module shared/__tests__/components/quick-search-preview-facts
 */
import { describe, expect, it } from 'vitest'
import { getPreviewFacts } from '@components/quick-search/preview-facts'
import { getPreviewSubtitle } from '@components/quick-search/preview-subtitle'
import {
  formatCompact,
  formatRange,
  formatSpan,
  getAge,
  shortName,
} from '@components/quick-search/preview-format'
import type { AnimePreview } from '@components/quick-search/preview-types'
import type { QuickSearchRow } from '@components/quick-search/types'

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

  it('splits the voice cast of a character by language', () => {
    const row: QuickSearchRow = {
      ...base,
      id: 'characters-1',
      type: 'characters',
      title: 'Frieren',
      tag: 'MAIN',
      meta: 'Sousou no Frieren +4',
    }
    const facts = getPreviewFacts(row, {
      type: 'characters',
      imageUrl: '/c',
      appearances: [],
      voiceCast: [
        { staffId: 1, name: 'Tanezaki, Atsumi', language: 'Japanese' },
        { staffId: 2, name: 'Rodak, Mallorie', language: 'English' },
        { staffId: 3, name: 'Ugalde, Erika', language: 'Spanish' },
      ],
    })
    expect(facts).toEqual([
      ['Japanese', 'Atsumi Tanezaki'],
      ['English', 'Mallorie Rodak'],
      ['Role', 'Main'],
      ['Dubs', '3 languages'],
    ])
  })

  it('names the dub languages of a voice actor, age beside the birthday', () => {
    const row: QuickSearchRow = {
      ...base,
      id: 'staff-118',
      type: 'staff',
      title: 'Hiroshi Kamiya',
      meta: 'VOICE ACTOR · 233 ROLES',
    }
    const preview = {
      type: 'staff' as const,
      imageUrl: '',
      kanji: '神谷浩史',
      voiceRoles: 233,
      credits: 9,
      birthday: '1975-01-28',
      languages: ['Japanese', 'English', 'Korean', 'French'],
      knownFor: [],
    }
    expect(getPreviewFacts(row, preview)).toEqual([
      ['Voice roles', '233'],
      ['Language', 'Japanese · English +2'],
      ['Staff credits', '9'],
      ['Birthday', `Jan 28, 1975 · ${getAge('1975-01-28')} y/o`],
    ])
    expect(
      getPreviewFacts(row, { ...preview, languages: ['Japanese'] })[1]
    ).toEqual(['Language', 'Japanese'])
  })

  it('counts magazine works by status', () => {
    const row: QuickSearchRow = {
      ...base,
      id: 'magazines-11',
      type: 'magazines',
      title: 'LaLa',
      meta: '265 MANGA',
    }
    expect(getPreviewFacts(row, undefined)).toEqual([['Manga', '265']])
    expect(
      getPreviewFacts(row, {
        type: 'magazines',
        works: 265,
        publishing: 19,
        finished: 244,
        hiatus: 2,
        firstYear: 1976,
        topManga: [],
      })
    ).toEqual([
      ['Manga', '265'],
      ['Publishing now', '19'],
    ])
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
