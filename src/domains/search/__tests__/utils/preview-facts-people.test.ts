/**
 * Unit tests for the quick-search preview facts of people and companies.
 *
 * @module domains/search/__tests__/utils/preview-facts-people
 */
import { describe, expect, it } from 'vitest'
import { getAge, getPreviewFacts } from '@search/utils/preview-facts'
import type { QuickSearchRow } from '@search/utils/search-rows'

const base = { thumb: 'poster', href: '/' } as const

describe('getPreviewFacts', () => {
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
