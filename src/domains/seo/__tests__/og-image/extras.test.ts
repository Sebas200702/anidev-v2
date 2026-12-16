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
  manga: vi.fn(),
}))
vi.mock('@anime/services/anime-characters', () => ({
  animeCharacterService: { getAnimeCharacters: mocks.characters },
}))
vi.mock('@anime/services/anime-staff', () => ({
  animeStaffService: { getAnimeStaff: mocks.staff },
}))
vi.mock('@manga/services/manga-page', () => ({
  mangaPageService: { getMangaPage: mocks.manga },
}))

import type { OgSource } from '@seo/services/og-image/loaders'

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

  it('collects up to six avatars of the cast', async () => {
    mocks.characters.mockResolvedValue({
      value: Array.from({ length: 8 }, (_, i) => ({
        imageUrl: `/media/character/${i + 1}/poster/small`,
      })),
    })
    const extra = await loadOgExtraSource('anime', 1, 'characters', base)
    expect(extra).toMatchObject({ kind: 'avatars', label: 'Characters' })
    expect(extra && 'urls' in extra && extra.urls).toHaveLength(6)
  })

  it('degrades when the cast service fails or has too few images', async () => {
    mocks.characters.mockRejectedValueOnce(new Error('down'))
    expect(await loadOgExtraSource('anime', 1, 'characters', base)).toBeNull()
    mocks.staff.mockResolvedValueOnce({
      value: [{ person: { imageUrl: '/media/staff/1/poster/small' } }],
    })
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
