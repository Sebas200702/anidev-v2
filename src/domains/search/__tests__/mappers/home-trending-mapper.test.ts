import { mapMagazineCard } from '@search/mappers/magazine-card'
/**
 * Tests for the home trending dossier mappers of the media and company picks.
 *
 * @module domains/search/__tests__/mappers/home-trending-mapper
 * @remarks
 * One test per catalog: only what that catalog maps distinctly. The mapper
 * unit keeps the service's DB and cache imports out.
 */
import type * as Rows from '@search/repositories/home-trending'
import {
  mapAnimeEntry,
  mapMagazineEntry,
  mapMangaEntry,
  mapMusicEntry,
  mapStudioEntry,
} from '@search/mappers/home-trending'
import { describe, expect, it } from 'vitest'
import { fieldOf, works } from './home-trending-fixtures'

describe('home trending mappers', () => {
  it('anime: season, score, banner and a synopsis without MAL credits', () => {
    const entry = mapAnimeEntry(
      {
        malId: 21,
        title: 'Shingeki no Kyojin',
        titleEnglish: 'Attack on Titan',
        titleJapanese: '進撃の巨人',
        season: 'fall',
        year: 2025,
        score: 8.5,
        members: 3_912_000,
        synopsis: 'Walls.\n\n[Written by MAL Rewrite]',
      } as Rows.TrendingAnimeRow,
      [
        {
          id: 1,
          mediaType: 'banner',
          src: 'https://anilist.co/b.jpg',
          size: null,
        },
      ]
    )

    expect(entry).toMatchObject({
      titleEnglish: 'Attack on Titan',
      titleJapanese: '進撃の巨人',
      altTitle: 'Attack on Titan',
      href: '/anime/21/shingeki-no-kyojin',
      synopsis: 'Walls.',
      metric: { label: 'Members', value: '3.9M' },
    })
    expect(entry.backdropUrl).toContain('/media/anime/21/banner')
    expect(entry.logoUrl).toBeUndefined()
    expect(fieldOf(entry).Season).toBe('Fall 2025')
    expect(entry.fields.find((f) => f.key === 'Score')).toEqual({
      key: 'Score',
      value: '8.50',
      isScore: true,
    })
  })

  it('manga: flipped authors and a link to its page', () => {
    const entry = mapMangaEntry({
      malId: 2,
      title: 'Berserk',
      titleEnglish: 'Berserk',
      titleJapanese: 'ベルセルク',
      authors: ['Miura, Kentarou', 'Mori, Kouji'],
      chapters: 0,
    } as Rows.TrendingMangaRow)

    expect(entry.titleEnglish).toBe('Berserk')
    expect(entry.titleJapanese).toBe('ベルセルク')
    expect(fieldOf(entry).Author).toBe('Kentarou Miura & Kouji Mori')
    expect(fieldOf(entry).Chapters).toBeUndefined()
    expect(entry.href).toBe('/manga/2/berserk')
  })

  it('music: opening number and the members of its anime', () => {
    const entry = mapMusicEntry({
      id: 4,
      title: 'Believe',
      sequence: 2,
      animeId: 21,
      anime: 'One Piece',
      members: 2_700_000,
      artists: ['Folder5'],
    } as Rows.TrendingMusicRow)

    expect(entry.href).toBe('/music/4/believe')
    expect(fieldOf(entry).Kind).toBe('Opening 2')
    expect(entry.metric).toEqual({ label: 'Members', value: '2.7M' })
  })

  it('studio: logo and a producer-filtered anime search', () => {
    const entry = mapStudioEntry({
      malId: 56,
      title: 'A-1 Pictures',
      established: 'May 9, 2005',
      hasLogo: true,
      inTop: 29,
      titles: 269,
      works,
    })

    expect(entry.href).toBe('/search/anime/producer-56')
    expect(entry.logoUrl).toContain('/media/studio/56/logo?r=2')
    expect(entry.metric).toEqual({ label: 'In top 300', value: '29' })
  })

  it('magazine: filtered by its id, else searched by name', () => {
    const row = { title: 'Shounen Jump', inTop: 40, series: 830, works }

    expect(mapMagazineEntry({ ...row, magazineId: 83 }).href).toBe(
      '/search/manga/magazine-83'
    )
    expect(mapMagazineEntry({ ...row, magazineId: null }).href).toBe(
      '/search/magazines/q-shounen-jump'
    )
  })

  it('magazine: its stored logo, else none', () => {
    const row = { title: 'Afternoon', inTop: 1, series: 2, works }
    const stored = { ...row, magazineId: 83, hasLogo: true }

    expect(mapMagazineEntry(stored).logoUrl).toBe('/media/magazine/83/logo?r=2')
    expect(
      mapMagazineEntry({ ...row, magazineId: 83, hasLogo: false }).logoUrl
    ).toBeUndefined()
  })

  it('magazine card: its stored logo, else none', () => {
    const row = {
      malId: 83,
      name: 'Afternoon',
      works: 2,
      topMangaId: null,
      topMangaTitle: null,
    }

    expect(mapMagazineCard({ ...row, hasLogo: true }).imageUrl).toBe(
      '/media/magazine/83/logo?r=2'
    )
    expect(mapMagazineCard({ ...row, hasLogo: false }).imageUrl).toBeNull()
  })
})
