/**
 * Unit tests for the quick-search row mapping of people and studios.
 *
 * @module domains/search/__tests__/utils/search-rows-people
 */
import { describe, expect, it } from 'vitest'
import { toQuickRows } from '@search/utils/search-rows'

describe('toQuickRows — characters', () => {
  it('shows the character alone: name, role, kanji and main anime', () => {
    const [row] = toQuickRows('characters', [
      {
        malId: 40,
        name: 'Monkey D., Luffy',
        nameKanji: 'モンキー・D・ルフィ',
        imageUrl: '/c.jpg',
        role: 'Main',
        anime: { malId: 21, title: 'One Piece' },
        animeCount: 31,
      },
    ])
    expect(row).toMatchObject({
      title: 'Luffy Monkey D.',
      subtitle: 'モンキー・D・ルフィ',
      tag: 'MAIN',
      meta: 'One Piece +30',
      thumb: 'round',
    })
  })

  it('shows the kanji name and an unknown role without facts', () => {
    const [row] = toQuickRows('characters', [
      { malId: 9, name: 'Frieren', nameKanji: 'フリーレン', imageUrl: '' },
    ])
    expect(row.subtitle).toBe('フリーレン')
    expect(row.tag).toBe('UNKNOWN')
  })

  it('never reads a voice cast', () => {
    const [row] = toQuickRows('characters', [
      {
        malId: 2,
        name: 'Fern',
        voiceActors: [{ name: 'Ichinose, Kana', language: 'Japanese' }],
      },
    ])
    expect(row.subtitle).toBeUndefined()
  })

  it('drops a kanji name that only repeats the name', () => {
    const [row] = toQuickRows('characters', [
      { malId: 1, name: 'Eisen', nameKanji: 'Eisen', imageUrl: '' },
    ])
    expect(row.subtitle).toBeUndefined()
  })
})

describe('toQuickRows — artists, staff, studios', () => {
  it('builds the artist href with the canonical page slug, fallback included', () => {
    const [row] = toQuickRows('artists', [{ id: 9, name: '♪♪' }])
    expect(row.href).toBe('/artist/9/artist')
  })

  it('maps artists with their best-known song and counts', () => {
    const [row] = toQuickRows('artists', [
      {
        id: 5088,
        name: 'YOASOBI',
        malId: 53823,
        songs: 20,
        anime: 11,
        imageUrl: '/p.jpg',
        topSong: { title: 'Yuusha', animeTitle: 'Sousou no Frieren' },
      },
    ])
    expect(row).toMatchObject({
      id: 'artists-5088',
      thumb: 'round',
      subtitle: 'Yuusha — Sousou no Frieren',
      meta: '20 SONGS · 11 ANIME',
      href: '/artist/5088/yoasobi',
    })
  })

  it('tags voice actors with their roles and birthday', () => {
    const [row] = toQuickRows('staff', [
      {
        malId: 17215,
        name: 'Tanezaki, Atsumi',
        imageUrl: '/s.jpg',
        favorites: null,
        kind: 'voice-actor',
        voiceRoles: 182,
        credits: 3,
        birthday: '1990-09-27',
      },
    ])
    expect(row).toMatchObject({
      title: 'Atsumi Tanezaki',
      tag: 'VOICE ACTOR',
      meta: '182 roles · b. 1990-09-27',
    })
  })

  it('tags production staff with their credits', () => {
    const [row] = toQuickRows('staff', [
      { malId: 1, name: 'Saitou, Keiichirou', kind: 'staff', credits: 8 },
    ])
    expect(row).toMatchObject({ tag: 'STAFF', meta: '8 credits' })
  })

  it('leaves favorites out of the staff facts', () => {
    const [row] = toQuickRows('staff', [
      { malId: 1, name: 'A', kind: 'staff', credits: 8, favorites: 900 },
    ])
    expect(row.meta).toBe('8 credits')
  })

  it('keeps the founding date as stored and hides an unknown one', () => {
    const [iso, unknown] = toQuickRows('studios', [
      { malId: 1, name: 'A', established: '1998-10-01' },
      { malId: 2, name: 'B', established: 'Unknown' },
    ])
    expect(iso.meta).toBe('EST. 1998-10-01')
    expect(unknown.meta).toBe('')
  })

  it('maps studios with founding date and work count', () => {
    const [row] = toQuickRows('studios', [
      {
        malId: 11,
        name: 'Madhouse',
        works: 381,
        established: 'Oct 17, 1972',
        role: 'studio',
      },
    ])
    expect(row).toMatchObject({
      thumb: 'logo',
      tag: 'STUDIO',
      meta: 'EST. OCT 17, 1972 · 381 TITLES',
      href: '/studio/11/madhouse',
    })
  })

  it('tags producers and licensors by their main role', () => {
    const [row] = toQuickRows('studios', [
      { malId: 17, name: 'Aniplex', works: 900, role: 'producer' },
    ])
    expect(row).toMatchObject({
      tag: 'PRODUCER',
      meta: '900 TITLES',
      href: '/search/anime/producer-17',
    })
  })

  it('skips malformed entries instead of throwing', () => {
    expect(
      toQuickRows('studios', [{ malId: 1, name: null, works: 2 }])
    ).toEqual([])
  })
})
