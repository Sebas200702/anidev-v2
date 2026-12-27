import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost',
  },
}))
const mocks = vi.hoisted(() => ({
  characters: vi.fn(),
  staff: vi.fn(),
  mangaCharacters: vi.fn(),
  mangaStaff: vi.fn(),
  fullCharacters: vi.fn(),
  mangaPage: vi.fn(),
}))
vi.mock('@anime/services/og-anime-cast', () => ({
  ogAnimeCastService: {
    getCharacterAvatars: mocks.characters,
    getStaffAvatars: mocks.staff,
  },
}))
vi.mock('@manga/services/og-manga-cast', () => ({
  ogMangaCastService: {
    getCharacterAvatars: mocks.mangaCharacters,
    getStaffAvatars: mocks.mangaStaff,
  },
}))
vi.mock('@anime/services/anime-characters', () => ({
  animeCharacterService: { getAnimeCharacters: mocks.fullCharacters },
}))
vi.mock('@manga/services/manga-page', () => ({
  mangaPageService: { getMangaPage: mocks.mangaPage },
}))

import type { OgSource } from '@seo/services/og-image'

const { loadOgExtraSource } = await import(
  '@seo/services/og-image/loaders/extras'
)

const base: OgSource = {
  title: 'T',
  facts: [],
  posterUrl: null,
  shape: 'poster',
}
const withStats = (stats: Record<string, number>): OgSource => ({
  ...base,
  stats,
})

describe('loadOgExtraSource', () => {
  it('has no detail on the overview or an unknown tab', async () => {
    expect(await loadOgExtraSource('anime', 1, undefined, base)).toBeNull()
    expect(await loadOgExtraSource('anime', 1, 'related', base)).toBeNull()
  })

  it('draws the episode count as a numeral', async () => {
    expect(
      await loadOgExtraSource(
        'anime',
        1,
        'episodes',
        withStats({ episodes: 26 })
      )
    ).toEqual({ kind: 'numeral', value: '26', label: 'Episodes' })
  })

  it('degrades when the count is missing', async () => {
    expect(
      await loadOgExtraSource(
        'anime',
        1,
        'episodes',
        withStats({ episodes: 0 })
      )
    ).toBeNull()
    expect(
      await loadOgExtraSource(
        'anime',
        1,
        'music',
        withStats({ openings: 0, endings: 0 })
      )
    ).toBeNull()
  })

  it('counts openings and endings on the music tab', async () => {
    expect(
      await loadOgExtraSource(
        'anime',
        1,
        'music',
        withStats({ openings: 1, endings: 4 })
      )
    ).toEqual({ kind: 'disc', value: '5', label: '1 OP · 4 ED' })
  })

  it('lists the first two themes as song rows when they are known', async () => {
    const songs = [
      { badge: 'OP', title: 'Tank!', artist: 'The Seatbelts' },
      { badge: 'ED', title: 'The Real Folk Blues', artist: 'The Seatbelts' },
      { badge: 'ED', title: 'Blue', artist: 'The Seatbelts' },
    ] as const
    expect(
      await loadOgExtraSource('anime', 1, 'music', {
        ...withStats({ openings: 1, endings: 2 }),
        songs: [...songs],
      })
    ).toEqual({
      kind: 'songs',
      songs: songs.slice(0, 2),
      label: '1 OP · 2 ED',
    })
  })

  it('asks for at most six avatars, never the whole cast', async () => {
    mocks.characters.mockResolvedValue(
      Array.from({ length: 6 }, (_, i) => `/media/character/${i + 1}/poster`)
    )
    const extra = await loadOgExtraSource('anime', 1, 'characters', base)
    expect(mocks.characters).toHaveBeenCalledWith(1, 6)
    expect(mocks.fullCharacters).not.toHaveBeenCalled()
    expect(extra).toMatchObject({ kind: 'avatars', label: 'Characters' })
    expect(extra && 'urls' in extra && extra.urls).toHaveLength(6)
  })

  it('caps a service that returns more than six', async () => {
    mocks.staff.mockResolvedValue(
      Array.from({ length: 9 }, (_, i) => `/media/staff/${i + 1}/poster`)
    )
    const extra = await loadOgExtraSource('anime', 1, 'staff', base)
    expect(mocks.staff).toHaveBeenCalledWith(1, 6)
    expect(extra && 'urls' in extra && extra.urls).toHaveLength(6)
  })

  it('loads only the getter of the tab (manga cast)', async () => {
    mocks.mangaCharacters.mockResolvedValue(['/media/a', '/media/b'])
    mocks.mangaStaff.mockResolvedValue(['/media/c', '/media/d'])
    await loadOgExtraSource('manga', 2, 'characters', base)
    expect(mocks.mangaCharacters).toHaveBeenCalledWith(2, 6)
    expect(mocks.mangaStaff).not.toHaveBeenCalled()
    expect(mocks.mangaPage).not.toHaveBeenCalled()
    await loadOgExtraSource('manga', 2, 'staff', base)
    expect(mocks.mangaStaff).toHaveBeenCalledWith(2, 6)
  })

  it('degrades when the cast service fails or has too few images', async () => {
    mocks.characters.mockRejectedValueOnce(new Error('down'))
    expect(await loadOgExtraSource('anime', 1, 'characters', base)).toBeNull()
    mocks.staff.mockResolvedValueOnce(['/media/staff/1/poster/small'])
    expect(await loadOgExtraSource('anime', 1, 'staff', base)).toBeNull()
  })

  it('uses the counts of studios, magazines and staff', async () => {
    expect(
      await loadOgExtraSource('studio', 1, 'anime', withStats({ anime: 291 }))
    ).toEqual({ kind: 'numeral', value: '291', label: 'Anime' })
    expect(
      await loadOgExtraSource('staff', 1, 'credits', withStats({ credits: 63 }))
    ).toEqual({ kind: 'numeral', value: '63', label: 'Credits' })
    expect(await loadOgExtraSource('magazine', 1, 'series', base)).toBeNull()
  })
})

describe('staff tab cards', () => {
  it('draws no anime numeral on the studio media tab', async () => {
    const source = withStats({ anime: 291 })
    expect(await loadOgExtraSource('studio', 1, 'media', source)).toBeNull()
  })

  it('draws no roles numeral on the media tab', async () => {
    const source = { stats: { voices: 12, credits: 3 } } as never
    expect(await loadOgExtraSource('staff', 81, 'media', source)).toBeNull()
  })
})
