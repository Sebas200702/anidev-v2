/**
 * Unit tests for the media and people top result parts, with and without
 * a preview.
 *
 * @module domains/search/__tests__/components/search-top-result-parts
 */
import { describe, expect, it } from 'vitest'
import { PARTS_MEDIA } from '@search/components/search-top-result/parts-media'
import { PARTS_PEOPLE } from '@search/components/search-top-result/parts-people'

const row = (patch: Record<string, unknown> = {}) =>
  ({ id: 'magazines-11', title: 'Frieren', href: '/x', ...patch }) as never
const work = { malId: 1, title: 'A', imageUrl: '/a.webp' }
const song = (animeTitle?: string, id = 7) => ({
  id,
  title: 'Idol',
  coverUrl: '/c.webp',
  animeTitle,
})
const p = (preview: Record<string, unknown>) => preview as never

describe('PARTS_MEDIA', () => {
  it('anime: score metric only with a score', () => {
    expect(PARTS_MEDIA.anime(row({ score: 9 }), undefined, {})).toMatchObject({
      synopsis: undefined,
      metric: { value: 9, isScore: true },
    })
    const parts = PARTS_MEDIA.anime(row(), p({ synopsis: null }), {})
    expect(parts.metric).toBeUndefined()
    expect(parts.synopsis).toBeUndefined()
  })

  it('manga: links the adaptation when present', () => {
    const parts = PARTS_MEDIA.manga(row(), p({ adaptation: work }), {})
    expect(parts.context?.items[0]?.href).toBe('/anime/1/a')
    expect(parts.actions).toEqual([
      { label: 'Watch anime', href: '/anime/1/a' },
    ])
    const bare = PARTS_MEDIA.manga(row(), undefined, {})
    expect(bare).toMatchObject({ context: undefined, actions: [] })
  })

  it('music: badge, more by artist and first stream', () => {
    const parts = PARTS_MEDIA.music(
      row({ badge: 'OP1' }),
      p({
        artist: { name: 'YOASOBI' },
        moreByArtist: [song('Oshi no Ko'), song(undefined, 8)],
        streams: [{ provider: 'Spotify', url: 'https://s' }],
      }),
      {}
    )
    expect(parts.metric).toEqual({ value: 'OP1', label: 'Theme' })
    expect(parts.context?.label).toBe('More by YOASOBI')
    expect(parts.context?.items.map(({ title }) => title)).toEqual([
      'Idol · Oshi no Ko',
      'Idol',
    ])
    expect(parts.context?.items.map(({ href }) => href)).toEqual([
      '/music/7/idol',
      '/music/8/idol',
    ])
    expect(parts.actions?.[0]?.label).toBe('Listen on Spotify')

    const other = PARTS_MEDIA.music(
      row(),
      p({ moreByArtist: [song()], streams: [] }),
      {}
    )
    expect(other.context?.label).toBe('More by the artist')
    expect(other).toMatchObject({ metric: undefined, actions: [] })
    expect(PARTS_MEDIA.music(row(), undefined, {}).context).toBeUndefined()
  })
})

describe('PARTS_PEOPLE', () => {
  it('characters: Japanese voice first, else the first one', () => {
    const cast = [
      { language: 'English', name: 'Mallorie' },
      { language: 'Japanese', name: 'Atsumi Tanezaki' },
    ]
    const parts = PARTS_PEOPLE.characters(
      row(),
      p({ voiceCast: cast, appearances: [work] }),
      { animeCount: 1200 }
    )
    expect(parts.metric).toEqual({ value: '1,200', label: 'Anime' })
    expect(parts.context?.label).toBe('Appears in')
    expect(parts.actions?.[0]?.href).toContain('atsumi')

    const english = PARTS_PEOPLE.characters(
      row(),
      p({ voiceCast: cast.slice(0, 1), appearances: [] }),
      {}
    )
    expect(english.actions?.[0]?.href).toContain('mallorie')
    expect(english.context).toBeUndefined()
    expect(PARTS_PEOPLE.characters(row(), undefined, {}).actions).toEqual([])
  })

  it('artists: song count and top songs', () => {
    const parts = PARTS_PEOPLE.artists(
      row(),
      p({ opCount: 3, edCount: 2, topSongs: [song('X'), song(undefined, 8)] }),
      {}
    )
    expect(parts.backdropUrl).toBe('/c.webp')
    expect(parts.metric).toEqual({ value: '5', label: 'Songs' })
    expect(parts.context?.items[0]?.title).toBe('Idol · X')
    expect(parts.context?.items.map(({ href }) => href)).toEqual([
      '/music/7/idol',
      '/music/8/idol',
    ])
    const bare = PARTS_PEOPLE.artists(row(), undefined, {})
    expect(bare).toMatchObject({ metric: undefined, context: undefined })
  })

  it('staff: voice roles, else credits', () => {
    const role = {
      characterId: 184947,
      character: 'Frieren',
      imageUrl: '/f',
      animeTitle: 'F',
    }
    const voice = PARTS_PEOPLE.staff(
      row(),
      p({
        voiceRoles: 4,
        credits: 9,
        knownFor: [
          role,
          { ...role, characterId: 188176, character: 'Fern', animeTitle: '' },
        ],
      }),
      {}
    )
    expect(voice.metric?.label).toBe('Voice roles')
    expect(voice.context?.items.map(({ title }) => title)).toEqual([
      'Frieren · F',
      'Fern',
    ])
    expect(voice.context?.items.map(({ href }) => href)).toEqual([
      '/character/184947/frieren',
      '/character/188176/fern',
    ])
    const crew = PARTS_PEOPLE.staff(
      row(),
      p({ voiceRoles: 0, credits: 9, knownFor: [] }),
      {}
    )
    expect(crew).toMatchObject({
      metric: { label: 'Credits' },
      context: undefined,
    })
    expect(PARTS_PEOPLE.staff(row(), undefined, {}).metric).toBeUndefined()
  })
})
