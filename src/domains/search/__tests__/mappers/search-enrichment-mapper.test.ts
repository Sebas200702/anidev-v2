/**
 * Tests for the pure catalog search enrichment mappers.
 *
 * @module domains/search/__tests__/mappers/search-enrichment-mapper
 */
import { describe, expect, it } from 'vitest'
import {
  mergeAnimeCard,
  mergeArtistCard,
  mergeCharacterCard,
  mergeMangaCard,
  mergeStaffCard,
} from '@search/mappers/search-enrichment'

describe('merge*Card', () => {
  it('adds anime fields, null when the row is missing', () => {
    const card = { malId: 1, title: 'X' } as never
    const row = {
      malId: 1,
      titleEnglish: 'Frieren',
      titleJapanese: '葬送のフリーレン',
      season: 'fall',
      episodes: 28,
      rank: 1,
      studio: 'Madhouse',
    }
    expect(mergeAnimeCard(card, row)).toEqual({ ...row, title: 'X' })
    expect(mergeAnimeCard(card, undefined)).toEqual({
      malId: 1,
      title: 'X',
      titleEnglish: null,
      titleJapanese: null,
      season: null,
      episodes: null,
      rank: null,
      studio: null,
    })
  })

  it('adds manga fields', () => {
    const card = { malId: 2 } as never
    expect(
      mergeMangaCard(card, {
        malId: 2,
        titleEnglish: 'Berserk',
        titleJapanese: 'ベルセルク',
        volumes: 42,
        serialization: 'Young Animal',
      })
    ).toEqual({
      malId: 2,
      titleEnglish: 'Berserk',
      titleJapanese: 'ベルセルク',
      volumes: 42,
      serialization: 'Young Animal',
    })
    expect(mergeMangaCard(card, undefined)).toEqual({
      malId: 2,
      titleEnglish: null,
      titleJapanese: null,
      volumes: null,
      serialization: null,
    })
  })

  it('adds character role, anime and voice actors', () => {
    const card = { malId: 3, name: 'Frieren' } as never
    expect(
      mergeCharacterCard(card, {
        malId: 3,
        roleRank: 0,
        animeCount: 2,
        animeMalId: 52991,
        animeTitle: 'Sousou no Frieren',
        voiceActors: [{ name: 'Tanezaki, Atsumi', language: 'Japanese' }],
      })
    ).toEqual({
      malId: 3,
      name: 'Frieren',
      role: 'Main',
      anime: { malId: 52991, title: 'Sousou no Frieren' },
      animeCount: 2,
      voiceActors: [{ name: 'Tanezaki, Atsumi', language: 'Japanese' }],
    })
    expect(mergeCharacterCard(card, undefined)).toMatchObject({
      role: null,
      anime: null,
      animeCount: 0,
      voiceActors: [],
    })
  })

  it('adds staff counts, birthday and kind', () => {
    const card = { malId: 17215 } as never
    expect(
      mergeStaffCard(card, {
        malId: 17215,
        birthday: '1990-09-27',
        voiceRoles: 182,
        credits: 40,
      })
    ).toEqual({
      malId: 17215,
      voiceRoles: 182,
      credits: 40,
      birthday: '1990-09-27',
      kind: 'voice-actor',
    })
    expect(mergeStaffCard(card, undefined)).toMatchObject({
      voiceRoles: 0,
      credits: 0,
      birthday: null,
      kind: 'staff',
    })
  })

  it('adds the artist top song', () => {
    const card = { id: 5088, name: 'YOASOBI' } as never
    expect(
      mergeArtistCard(card, {
        artistId: 5088,
        songTitle: 'Yuusha',
        animeTitle: 'Sousou no Frieren',
      })
    ).toEqual({
      id: 5088,
      name: 'YOASOBI',
      topSong: { title: 'Yuusha', animeTitle: 'Sousou no Frieren' },
    })
    expect(mergeArtistCard(card, undefined)).toMatchObject({ topSong: null })
  })
})
